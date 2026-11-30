import { prisma } from "@/lib/prisma";
import { ValkeyService } from "./valkey.service";
import { toZonedTime, fromZonedTime, format } from "date-fns-tz";
import { addMinutes, isAfter, isBefore } from "date-fns";

export interface TimeSlot {
  startTime: string; // ISO 8601 UTC string (e.g. "2026-11-30T14:00:00.000Z")
  endTime: string;   // ISO 8601 UTC string
  displayTimeHost: string;  // e.g. "09:00 AM" in clinic/host timezone
  displayTimeGuest: string; // e.g. "02:30 PM" in patient timezone
  available: boolean;
  practitionerName?: string;
}

export interface DayAvailability {
  date: string; // "YYYY-MM-DD"
  hasAvailableSlots: boolean;
  slots: TimeSlot[];
}

export class AvailabilityService {
  // --------------------------------------------------------------------------
  // Fetch Host / Practice Availability Settings
  // --------------------------------------------------------------------------
  static async getHostSchedule(userId: string) {
    const rules = await prisma.availabilityRule.findMany({
      where: { userId },
      include: {
        breaks: {
          orderBy: { startTime: "asc" },
        },
      },
      orderBy: { dayOfWeek: "asc" },
    });

    const unavailableDates = await prisma.unavailableDate.findMany({
      where: { userId },
      orderBy: { startDate: "asc" },
    });

    const timeBlocks = await prisma.timeBlock.findMany({
      where: { userId },
      include: { practitioner: true },
      orderBy: { startTime: "asc" },
    });

    const practitioners = await prisma.practitioner.findMany({
      where: { userId, isActive: true },
      include: { schedules: true },
    });

    const profile = await prisma.userProfile.findUnique({
      where: { userId },
      select: {
        timeZone: true,
        bufferTimeMinutes: true,
        minNoticeHours: true,
        maxNoticeDays: true,
      },
    });

    return {
      rules,
      unavailableDates,
      timeBlocks,
      practitioners,
      settings: profile || {
        timeZone: "UTC",
        bufferTimeMinutes: 10,
        minNoticeHours: 2,
        maxNoticeDays: 60,
      },
    };
  }

  // --------------------------------------------------------------------------
  // Update Practice / Host Weekly Schedule Rules
  // --------------------------------------------------------------------------
  static async updateSchedule(
    userId: string,
    rules: Array<{
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      isEnabled: boolean;
      breaks?: Array<{ startTime: string; endTime: string; label?: string }>;
    }>
  ) {
    const updated = await prisma.$transaction(async (tx) => {
      const results = [];
      for (const rule of rules) {
        const savedRule = await tx.availabilityRule.upsert({
          where: {
            userId_dayOfWeek: {
              userId,
              dayOfWeek: rule.dayOfWeek,
            },
          },
          update: {
            startTime: rule.startTime,
            endTime: rule.endTime,
            isEnabled: rule.isEnabled,
          },
          create: {
            userId,
            dayOfWeek: rule.dayOfWeek,
            startTime: rule.startTime,
            endTime: rule.endTime,
            isEnabled: rule.isEnabled,
          },
        });

        if (rule.breaks !== undefined) {
          await tx.availabilityBreak.deleteMany({
            where: { availabilityRuleId: savedRule.id },
          });

          if (rule.breaks.length > 0) {
            await tx.availabilityBreak.createMany({
              data: rule.breaks.map((b) => ({
                availabilityRuleId: savedRule.id,
                startTime: b.startTime,
                endTime: b.endTime,
                label: b.label || "Break",
              })),
            });
          }
        }

        results.push(savedRule);
      }
      return results;
    });

    await ValkeyService.invalidateHostAvailability(userId);
    return updated;
  }

  // --------------------------------------------------------------------------
  // Unavailable Dates Management (Holidays / Closed Days)
  // --------------------------------------------------------------------------
  static async addUnavailableDate(
    userId: string,
    data: {
      startDate: string | Date;
      endDate: string | Date;
      reason?: string;
      isFullDay?: boolean;
    }
  ) {
    const record = await prisma.unavailableDate.create({
      data: {
        userId,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        reason: data.reason || null,
        isFullDay: data.isFullDay ?? true,
      },
    });

    await ValkeyService.invalidateHostAvailability(userId);
    return record;
  }

  static async removeUnavailableDate(userId: string, id: string) {
    const deleted = await prisma.unavailableDate.deleteMany({
      where: { id, userId },
    });

    await ValkeyService.invalidateHostAvailability(userId);
    return deleted;
  }

  // --------------------------------------------------------------------------
  // Time Block Management (Breaks, Leave, Emergencies)
  // --------------------------------------------------------------------------
  static async addTimeBlock(
    userId: string,
    data: {
      practitionerId?: string | null;
      title: string;
      type?: "BREAK" | "LEAVE" | "EMERGENCY";
      startTime: string | Date;
      endTime: string | Date;
      notes?: string | null;
    }
  ) {
    const block = await prisma.timeBlock.create({
      data: {
        userId,
        practitionerId: data.practitionerId || null,
        title: data.title,
        type: data.type || "BREAK",
        startTime: new Date(data.startTime),
        endTime: new Date(data.endTime),
        notes: data.notes,
      },
    });

    await ValkeyService.invalidateHostAvailability(userId);
    return block;
  }

  static async getTimeBlocks(userId: string) {
    return prisma.timeBlock.findMany({
      where: { userId },
      include: { practitioner: true },
      orderBy: { startTime: "asc" },
    });
  }

  static async removeTimeBlock(userId: string, id: string) {
    const deleted = await prisma.timeBlock.deleteMany({
      where: { id, userId },
    });
    await ValkeyService.invalidateHostAvailability(userId);
    return deleted;
  }

  // --------------------------------------------------------------------------
  // Calculate Dynamic Available Slots for a Given Date
  // --------------------------------------------------------------------------
  static async getAvailableSlots(params: {
    hostId: string;
    duration: number; // in minutes
    dateStr: string;  // YYYY-MM-DD
    guestTimeZone?: string;
    practitionerId?: string | null;
  }): Promise<TimeSlot[]> {
    const { hostId, duration, dateStr, practitionerId } = params;

    // 1. Check Valkey availability cache (if no practitioner filter)
    if (!practitionerId) {
      const cached = await ValkeyService.getCachedAvailability(hostId, dateStr, duration);
      if (cached) {
        const guestTz = params.guestTimeZone || "UTC";
        return cached.map((slot: TimeSlot) => {
          const utcDate = new Date(slot.startTime);
          const zoned = toZonedTime(utcDate, guestTz);
          return {
            ...slot,
            displayTimeGuest: format(zoned, "hh:mm a", { timeZone: guestTz }),
          };
        });
      }
    }

    // 2. Load Clinic / Provider settings and profile
    const profile = await prisma.userProfile.findUnique({
      where: { userId: hostId },
    });
    const hostTz = profile?.timeZone || "UTC";
    const guestTz = params.guestTimeZone || hostTz;
    const bufferMinutes = profile?.bufferTimeMinutes || 10;
    const minNoticeHours = profile?.minNoticeHours || 2;
    const maxNoticeDays = profile?.maxNoticeDays || 60;

    const now = new Date();
    const minBookingTime = addMinutes(now, minNoticeHours * 60);
    const maxBookingDate = addMinutes(now, maxNoticeDays * 24 * 60);

    // Parse the requested date in host timezone
    const [year, month, day] = dateStr.split("-").map(Number);
    const targetZonedNoon = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    const dayOfWeek = toZonedTime(targetZonedNoon, hostTz).getDay(); // 0 = Sun ... 6 = Sat

    // 3. Check Practice-wide Unavailable Dates
    const startOfDayUTC = fromZonedTime(new Date(`${dateStr}T00:00:00`), hostTz);
    const endOfDayUTC = fromZonedTime(new Date(`${dateStr}T23:59:59.999`), hostTz);

    const isUnavailable = await prisma.unavailableDate.findFirst({
      where: {
        userId: hostId,
        startDate: { lte: endOfDayUTC },
        endDate: { gte: startOfDayUTC },
      },
    });

    if (isUnavailable) {
      return [];
    }

    // 4. Find Working Schedule for this day (Practitioner or Clinic-wide)
    let startTimeStr = "09:00";
    let endTimeStr = "17:00";
    let breaks: Array<{ startTime: string; endTime: string }> = [];

    if (practitionerId) {
      const pSchedule = await prisma.practitionerSchedule.findUnique({
        where: {
          practitionerId_dayOfWeek: {
            practitionerId,
            dayOfWeek,
          },
        },
      });

      if (!pSchedule || !pSchedule.isEnabled) {
        return [];
      }
      startTimeStr = pSchedule.startTime;
      endTimeStr = pSchedule.endTime;
    } else {
      const rule = await prisma.availabilityRule.findUnique({
        where: {
          userId_dayOfWeek: {
            userId: hostId,
            dayOfWeek,
          },
        },
        include: {
          breaks: true,
        },
      });

      if (!rule || !rule.isEnabled) {
        return [];
      }
      startTimeStr = rule.startTime;
      endTimeStr = rule.endTime;
      breaks = rule.breaks;
    }

    // 5. Query Time Blocks (Breaks, Leave, Emergencies)
    const timeBlocks = await prisma.timeBlock.findMany({
      where: {
        userId: hostId,
        ...(practitionerId
          ? { OR: [{ practitionerId }, { practitionerId: null }] }
          : {}),
        startTime: { lt: endOfDayUTC },
        endTime: { gt: startOfDayUTC },
      },
    });

    // 6. Query existing confirmed or pending bookings on this day in UTC
    const existingBookings = await prisma.booking.findMany({
      where: {
        hostId,
        ...(practitionerId ? { practitionerId } : {}),
        status: { in: ["CONFIRMED", "PENDING"] },
        startTime: { lt: addMinutes(endOfDayUTC, bufferMinutes) },
        endTime: { gt: addMinutes(startOfDayUTC, -bufferMinutes) },
      },
      select: {
        startTime: true,
        endTime: true,
      },
    });

    // 7. Generate time slots
    const slots: TimeSlot[] = [];
    const rangeStartUTC = fromZonedTime(`${dateStr}T${startTimeStr.padStart(5, "0")}:00`, hostTz);
    const rangeEndUTC = fromZonedTime(`${dateStr}T${endTimeStr.padStart(5, "0")}:00`, hostTz);

    let currentSlotStartUTC = rangeStartUTC;
    const stepMinutes = duration <= 30 ? duration : 30;

    while (true) {
      const currentSlotEndUTC = addMinutes(currentSlotStartUTC, duration);

      if (isAfter(currentSlotEndUTC, rangeEndUTC)) {
        break;
      }

      const isPastNotice = isAfter(currentSlotStartUTC, minBookingTime);
      const isBeforeMaxWindow = isBefore(currentSlotStartUTC, maxBookingDate);
      let isAvailable = isPastNotice && isBeforeMaxWindow;

      // Check recurring breaks
      if (isAvailable && breaks.length > 0) {
        for (const b of breaks) {
          const breakStartUTC = fromZonedTime(`${dateStr}T${b.startTime}:00`, hostTz);
          const breakEndUTC = fromZonedTime(`${dateStr}T${b.endTime}:00`, hostTz);

          if (
            isBefore(currentSlotStartUTC, breakEndUTC) &&
            isAfter(currentSlotEndUTC, breakStartUTC)
          ) {
            isAvailable = false;
            break;
          }
        }
      }

      // Check Time Blocks (Leave, Emergencies, Custom Breaks)
      if (isAvailable && timeBlocks.length > 0) {
        for (const block of timeBlocks) {
          if (
            isBefore(currentSlotStartUTC, block.endTime) &&
            isAfter(currentSlotEndUTC, block.startTime)
          ) {
            isAvailable = false;
            break;
          }
        }
      }

      // Check existing bookings + buffer time
      if (isAvailable) {
        for (const booking of existingBookings) {
          const bufferedBookingStart = addMinutes(booking.startTime, -bufferMinutes);
          const bufferedBookingEnd = addMinutes(booking.endTime, bufferMinutes);

          if (
            isBefore(currentSlotStartUTC, bufferedBookingEnd) &&
            isAfter(currentSlotEndUTC, bufferedBookingStart)
          ) {
            isAvailable = false;
            break;
          }
        }
      }

      const zonedSlotHost = toZonedTime(currentSlotStartUTC, hostTz);
      const zonedSlotGuest = toZonedTime(currentSlotStartUTC, guestTz);

      slots.push({
        startTime: currentSlotStartUTC.toISOString(),
        endTime: currentSlotEndUTC.toISOString(),
        displayTimeHost: format(zonedSlotHost, "hh:mm a", { timeZone: hostTz }),
        displayTimeGuest: format(zonedSlotGuest, "hh:mm a", { timeZone: guestTz }),
        available: isAvailable,
      });

      currentSlotStartUTC = addMinutes(currentSlotStartUTC, stepMinutes);
    }

    // Cache in Valkey if clinic-wide
    if (!practitionerId) {
      await ValkeyService.setCachedAvailability(hostId, dateStr, duration, slots, 300);
    }

    return slots;
  }
}
