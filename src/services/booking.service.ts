import { prisma } from "@/lib/prisma";
import { ValkeyService } from "./valkey.service";
import { WaitlistService } from "./waitlist.service";
import { BookingStatus, OutboxStatus } from "@prisma/client";
import {
  KAFKA_TOPICS,
  AppointmentCreatedPayload,
  AppointmentCancelledPayload,
} from "@/contracts/events";

export interface CreateBookingDTO {
  appointmentTypeId: string;
  practitionerId?: string | null;
  guestName: string;
  guestEmail: string;
  guestPhone?: string;
  visitReason?: string;
  patientType?: "NEW" | "RETURNING";
  privacyConsent?: boolean;
  guestNotes?: string | null;
  guestTimeZone?: string;
  startTime: string; // ISO 8601 UTC string
  idempotencyKey?: string;
}

export interface CancelBookingDTO {
  bookingId: string;
  cancelledBy: "HOST" | "GUEST" | "SYSTEM";
  cancellationReason?: string;
  hostId?: string; // If host initiated
  guestEmail?: string; // If guest initiated
}

export interface RescheduleBookingDTO {
  bookingId: string;
  newStartTime: string;
  guestEmail: string;
  reason?: string;
}

export class BookingService {
  // --------------------------------------------------------------------------
  // Create New Booking (Atomic, Double-Booking Protected, Valkey + DB)
  // --------------------------------------------------------------------------
  static async createBooking(dto: CreateBookingDTO) {
    const startTimeDate = new Date(dto.startTime);
    if (isNaN(startTimeDate.getTime())) {
      throw new Error("Invalid start time format.");
    }

    // 1. Fetch appointment type
    const appointmentType = await prisma.appointmentType.findUnique({
      where: { id: dto.appointmentTypeId },
      include: {
        user: {
          include: {
            profile: true,
          },
        },
      },
    });

    if (!appointmentType || !appointmentType.isActive) {
      throw new Error("The selected appointment type is invalid or inactive.");
    }

    const hostId = appointmentType.userId;
    const hostProfile = appointmentType.user.profile;
    const hostUser = appointmentType.user;
    const durationMinutes = appointmentType.duration;
    const endTimeDate = new Date(startTimeDate.getTime() + durationMinutes * 60 * 1000);

    // Fetch practitioner if selected
    let practitionerName: string | null = null;
    if (dto.practitionerId) {
      const practitioner = await prisma.practitioner.findUnique({
        where: { id: dto.practitionerId },
      });
      practitionerName = practitioner?.name || null;
    }

    // 2. Acquire Temporary Slot Lock in Valkey (prevents concurrent race conditions)
    const lockKeyId = dto.practitionerId ? `${hostId}:${dto.practitionerId}` : hostId;
    const lockResult = await ValkeyService.acquireSlotLock(
      lockKeyId,
      startTimeDate,
      dto.guestEmail,
      180 // 3 minutes TTL during checkout
    );

    if (!lockResult.acquired) {
      throw new Error(
        "This appointment slot is currently being booked by someone else. Please select another time or wait 3 minutes."
      );
    }

    try {
      // 3. PostgreSQL Transaction: Double-Booking Guarantee + Transactional Outbox
      const result = await prisma.$transaction(async (tx) => {
        // Enforce DB-level overlap check against any active bookings
        const overlapping = await tx.booking.findFirst({
          where: {
            hostId,
            ...(dto.practitionerId ? { practitionerId: dto.practitionerId } : {}),
            status: { in: [BookingStatus.CONFIRMED, BookingStatus.PENDING] },
            AND: [
              { startTime: { lt: endTimeDate } },
              { endTime: { gt: startTimeDate } },
            ],
          },
        });

        if (overlapping) {
          throw new Error(
            "This appointment slot has already been confirmed. Please select another time."
          );
        }

        // Location / Meeting Link
        const meetingLink =
          appointmentType.mode === "ONLINE"
            ? (appointmentType.locationDetails || `https://meet.google.com/sch-${Math.random().toString(36).substring(2, 6)}-${Math.random().toString(36).substring(2, 6)}`)
            : (appointmentType.locationDetails || "Clinic Office / In-Person Studio");

        // Create the booking
        const booking = await tx.booking.create({
          data: {
            appointmentTypeId: appointmentType.id,
            hostId,
            practitionerId: dto.practitionerId || null,
            guestName: dto.guestName.trim(),
            guestEmail: dto.guestEmail.trim().toLowerCase(),
            guestPhone: dto.guestPhone?.trim() || null,
            visitReason: dto.visitReason?.trim() || null,
            patientType: dto.patientType || "NEW",
            privacyConsent: dto.privacyConsent ?? true,
            guestNotes: dto.guestNotes?.trim(),
            guestTimeZone: dto.guestTimeZone || "UTC",
            startTime: startTimeDate,
            endTime: endTimeDate,
            status: BookingStatus.CONFIRMED,
            meetingLink,
          },
        });

        // Record booking history entry
        await tx.bookingHistory.create({
          data: {
            bookingId: booking.id,
            previousStatus: null,
            newStatus: BookingStatus.CONFIRMED,
            changedBy: "GUEST",
            note: `Patient ${dto.guestName} booked ${appointmentType.title} (${dto.patientType || "NEW"} patient)`,
          },
        });

        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

        // Write Transactional Outbox Event for Kafka
        const eventPayload: AppointmentCreatedPayload = {
          bookingId: booking.id,
          appointmentTypeId: appointmentType.id,
          appointmentTitle: appointmentType.title,
          duration: appointmentType.duration,
          price: appointmentType.price,
          mode: appointmentType.mode,
          hostId,
          hostName: hostProfile?.fullName || "Health Provider",
          hostEmail: hostUser.email,
          hostTimeZone: hostProfile?.timeZone || "UTC",
          practitionerName,
          guestName: booking.guestName,
          guestEmail: booking.guestEmail,
          guestPhone: booking.guestPhone,
          visitReason: booking.visitReason,
          patientType: booking.patientType as any,
          guestNotes: booking.guestNotes,
          guestTimeZone: booking.guestTimeZone,
          startTime: booking.startTime.toISOString(),
          endTime: booking.endTime.toISOString(),
          meetingLink: booking.meetingLink,
          confirmUrl: `${appUrl}/book/confirmation/${booking.id}?action=confirm`,
          cancelUrl: `${appUrl}/book/confirmation/${booking.id}?action=cancel`,
        };

        await tx.outboxEvent.create({
          data: {
            aggregateType: "BOOKING",
            aggregateId: booking.id,
            eventType: KAFKA_TOPICS.APPOINTMENT_CREATED,
            payload: eventPayload as any,
            status: OutboxStatus.PENDING,
          },
        });

        return booking;
      });

      // 4. Invalidate host's availability cache in Valkey
      await ValkeyService.invalidateHostAvailability(hostId);

      return result;
    } finally {
      // 5. Release temporary slot lock in Valkey
      await ValkeyService.releaseSlotLock(lockResult.lockKey, lockResult.lockValue);
    }
  }

  // --------------------------------------------------------------------------
  // Cancel Booking (With Automatic Waitlist Trigger)
  // --------------------------------------------------------------------------
  static async cancelBooking(dto: CancelBookingDTO) {
    const booking = await prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: {
        appointmentType: true,
        host: {
          include: {
            profile: true,
          },
        },
      },
    });

    if (!booking) {
      throw new Error("Booking not found.");
    }

    if (booking.status === BookingStatus.CANCELLED) {
      return booking;
    }

    // Authorization check
    if (dto.hostId && booking.hostId !== dto.hostId) {
      throw new Error("Unauthorized: provider does not own this booking.");
    }
    if (dto.guestEmail && booking.guestEmail.toLowerCase() !== dto.guestEmail.toLowerCase()) {
      throw new Error("Unauthorized: email mismatch.");
    }

    const previousStatus = booking.status;

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.booking.update({
        where: { id: dto.bookingId },
        data: {
          status: BookingStatus.CANCELLED,
          cancellationReason: dto.cancellationReason || "Cancelled by patient or clinic",
        },
      });

      await tx.bookingHistory.create({
        data: {
          bookingId: booking.id,
          previousStatus,
          newStatus: BookingStatus.CANCELLED,
          changedBy: dto.cancelledBy,
          note: `Cancelled by ${dto.cancelledBy}: ${dto.cancellationReason || "No reason provided"}`,
        },
      });

      const eventPayload: AppointmentCancelledPayload = {
        bookingId: booking.id,
        appointmentTypeId: booking.appointmentTypeId,
        appointmentTitle: booking.appointmentType.title,
        hostId: booking.hostId,
        hostName: booking.host.profile?.fullName || "Health Provider",
        hostEmail: booking.host.email,
        guestName: booking.guestName,
        guestEmail: booking.guestEmail,
        startTime: booking.startTime.toISOString(),
        endTime: booking.endTime.toISOString(),
        cancelledBy: dto.cancelledBy,
        cancellationReason: dto.cancellationReason,
      };

      await tx.outboxEvent.create({
        data: {
          aggregateType: "BOOKING",
          aggregateId: booking.id,
          eventType: KAFKA_TOPICS.APPOINTMENT_CANCELLED,
          payload: eventPayload as any,
          status: OutboxStatus.PENDING,
        },
      });

      return updated;
    });

    // Invalidate Valkey cache so slot opens back up immediately
    await ValkeyService.invalidateHostAvailability(booking.hostId);

    // AUTO-OFFER FREED SLOT TO WAITLIST
    try {
      await WaitlistService.checkAndOfferFreedSlot(
        booking.appointmentTypeId,
        booking.startTime,
        booking.endTime
      );
    } catch (err: any) {
      console.warn("[Waitlist Error on cancellation]:", err.message);
    }

    return result;
  }

  // --------------------------------------------------------------------------
  // 1-Click Confirm Attendance from Automated Reminder
  // --------------------------------------------------------------------------
  static async confirmBookingByPatient(bookingId: string) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new Error("Booking not found.");
    }

    const updated = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        confirmedByGuest: true,
      },
    });

    await prisma.bookingHistory.create({
      data: {
        bookingId: booking.id,
        previousStatus: booking.status,
        newStatus: booking.status,
        changedBy: "GUEST",
        note: "Patient confirmed attendance via 1-click automated reminder link.",
      },
    });

    return updated;
  }

  // --------------------------------------------------------------------------
  // Reschedule Booking
  // --------------------------------------------------------------------------
  static async rescheduleBooking(dto: RescheduleBookingDTO) {
    const existing = await prisma.booking.findUnique({
      where: { id: dto.bookingId },
      include: { appointmentType: true },
    });

    if (!existing) throw new Error("Booking not found.");
    if (existing.guestEmail.toLowerCase() !== dto.guestEmail.toLowerCase()) {
      throw new Error("Unauthorized: email mismatch.");
    }

    // Cancel old booking
    await this.cancelBooking({
      bookingId: dto.bookingId,
      cancelledBy: "GUEST",
      cancellationReason: `Rescheduled to ${dto.newStartTime}${dto.reason ? `: ${dto.reason}` : ""}`,
      guestEmail: dto.guestEmail,
    });

    // Create new booking
    const newBooking = await this.createBooking({
      appointmentTypeId: existing.appointmentTypeId,
      practitionerId: existing.practitionerId,
      guestName: existing.guestName,
      guestEmail: existing.guestEmail,
      guestPhone: existing.guestPhone || undefined,
      visitReason: existing.visitReason || undefined,
      patientType: existing.patientType as any,
      privacyConsent: true,
      guestNotes: existing.guestNotes || undefined,
      guestTimeZone: existing.guestTimeZone,
      startTime: dto.newStartTime,
    });

    return newBooking;
  }

  // --------------------------------------------------------------------------
  // Provider Dashboard Schedule & No-Show Metrics
  // --------------------------------------------------------------------------
  static async getProviderSchedule(hostId: string, dateStr?: string) {
    const targetDateStr = dateStr || new Date().toISOString().split("T")[0];
    const dayStart = new Date(`${targetDateStr}T00:00:00.000Z`);
    const dayEnd = new Date(`${targetDateStr}T23:59:59.999Z`);

    const [dailyBookings, allBookings, timeBlocks, practitioners] = await Promise.all([
      prisma.booking.findMany({
        where: {
          hostId,
          startTime: { gte: dayStart, lte: dayEnd },
        },
        include: {
          appointmentType: true,
          practitioner: true,
        },
        orderBy: { startTime: "asc" },
      }),
      prisma.booking.findMany({
        where: { hostId },
        select: { status: true, confirmedByGuest: true, startTime: true },
      }),
      prisma.timeBlock.findMany({
        where: {
          userId: hostId,
          startTime: { lte: dayEnd },
          endTime: { gte: dayStart },
        },
        include: { practitioner: true },
        orderBy: { startTime: "asc" },
      }),
      prisma.practitioner.findMany({
        where: { userId: hostId, isActive: true },
        include: { schedules: true },
      }),
    ]);

    // Calculate No-Show Rate Stat
    const totalScheduled = allBookings.length;
    const cancelledCount = allBookings.filter((b) => b.status === "CANCELLED").length;
    const completedCount = allBookings.filter((b) => b.status === "COMPLETED").length;
    const confirmedCount = allBookings.filter((b) => b.confirmedByGuest).length;

    // No-show rate metric: cancelled or past unconfirmed vs total
    const now = new Date();
    const pastBookings = allBookings.filter((b) => new Date(b.startTime) < now);
    const unconfirmedPast = pastBookings.filter((b) => !b.confirmedByGuest && b.status !== "COMPLETED").length;
    const noShowRate = pastBookings.length > 0
      ? Math.round((unconfirmedPast / pastBookings.length) * 100)
      : 0;

    return {
      date: targetDateStr,
      dailyBookings,
      timeBlocks,
      practitioners,
      metrics: {
        totalScheduled,
        cancelledCount,
        completedCount,
        confirmedCount,
        noShowRatePercent: noShowRate,
      },
    };
  }

  // --------------------------------------------------------------------------
  // List Host Bookings (with filtering, pagination & search)
  // --------------------------------------------------------------------------
  static async listHostBookings(
    hostId: string,
    filter?: {
      status?: BookingStatus;
      search?: string;
      limit?: number;
      offset?: number;
    }
  ) {
    const where: any = { hostId };
    if (filter?.status) {
      where.status = filter.status;
    }
    if (filter?.search) {
      where.OR = [
        { guestName: { contains: filter.search, mode: "insensitive" } },
        { guestEmail: { contains: filter.search, mode: "insensitive" } },
        { visitReason: { contains: filter.search, mode: "insensitive" } },
      ];
    }

    const [bookings, total] = await Promise.all([
      prisma.booking.findMany({
        where,
        include: {
          appointmentType: true,
          practitioner: true,
          history: {
            orderBy: { createdAt: "desc" },
            take: 3,
          },
        },
        orderBy: { startTime: "desc" },
        take: filter?.limit || 50,
        skip: filter?.offset || 0,
      }),
      prisma.booking.count({ where }),
    ]);

    return { bookings, total };
  }

  // --------------------------------------------------------------------------
  // Update Booking Status (e.g. from Host Dashboard)
  // --------------------------------------------------------------------------
  static async updateStatus(
    bookingId: string,
    hostId: string,
    newStatus: BookingStatus,
    note?: string
  ) {
    if (newStatus === BookingStatus.CANCELLED) {
      return this.cancelBooking({
        bookingId,
        cancelledBy: "HOST",
        cancellationReason: note || "Cancelled by host",
        hostId,
      });
    }

    const booking = await prisma.booking.findFirst({
      where: { id: bookingId, hostId },
      include: { appointmentType: true, practitioner: true },
    });

    if (!booking) {
      throw new Error("Booking not found or unauthorized.");
    }

    const previousStatus = booking.status;
    if (previousStatus === newStatus) {
      return booking;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const b = await tx.booking.update({
        where: { id: bookingId },
        data: {
          status: newStatus,
        },
        include: { appointmentType: true, practitioner: true },
      });

      await tx.bookingHistory.create({
        data: {
          bookingId,
          previousStatus,
          newStatus,
          changedBy: "HOST",
          note: note || `Status updated to ${newStatus}`,
        },
      });

      return b;
    });

    await ValkeyService.invalidateHostAvailability(hostId);
    return updated;
  }

  // --------------------------------------------------------------------------
  // Public Booking Details (Clean minimal without sensitive internal metadata)
  // --------------------------------------------------------------------------
  static async getHostDashboardStats(hostId: string) {
    const now = new Date();
    const todayStart = new Date(now.toISOString().split("T")[0] + "T00:00:00.000Z");
    const todayEnd = new Date(now.toISOString().split("T")[0] + "T23:59:59.999Z");

    const [bookings, dailySchedule, timeBlocks, practitioners] = await Promise.all([
      prisma.booking.findMany({
        where: { hostId },
        include: {
          appointmentType: true,
          practitioner: true,
        },
        orderBy: { startTime: "desc" },
      }),
      prisma.booking.findMany({
        where: {
          hostId,
          startTime: { gte: todayStart, lte: todayEnd },
        },
        include: {
          appointmentType: true,
          practitioner: true,
        },
        orderBy: { startTime: "asc" },
      }),
      prisma.timeBlock.findMany({
        where: {
          userId: hostId,
          startTime: { lte: todayEnd },
          endTime: { gte: todayStart },
        },
        include: { practitioner: true },
        orderBy: { startTime: "asc" },
      }),
      prisma.practitioner.findMany({
        where: { userId: hostId, isActive: true },
        include: { schedules: true },
      }),
    ]);

    const total = bookings.length;
    const upcoming = bookings.filter((b) => new Date(b.startTime) >= now && b.status === "CONFIRMED").length;
    const completed = bookings.filter((b) => b.status === "COMPLETED" || (new Date(b.endTime) < now && b.status === "CONFIRMED")).length;
    const cancelled = bookings.filter((b) => b.status === "CANCELLED").length;
    const confirmedCount = bookings.filter((b) => b.confirmedByGuest).length;

    const pastBookings = bookings.filter((b) => new Date(b.startTime) < now);
    const unconfirmedPast = pastBookings.filter((b) => !b.confirmedByGuest && b.status !== "COMPLETED").length;
    const noShowRate = pastBookings.length > 0 ? Math.round((unconfirmedPast / pastBookings.length) * 100) : 0;

    return {
      metrics: {
        total,
        upcoming,
        completed,
        cancelled,
        confirmedCount,
        noShowRatePercent: noShowRate,
      },
      dailySchedule,
      timeBlocks,
      practitioners,
      recentBookings: bookings.slice(0, 5),
    };
  }

  static async getBookingById(bookingId: string) {
    return prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        appointmentType: true,
        host: {
          include: {
            profile: true,
          },
        },
        practitioner: true,
      },
    });
  }

  static async getPublicBooking(bookingId: string) {
    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        appointmentType: {
          select: {
            title: true,
            duration: true,
            price: true,
            mode: true,
            locationDetails: true,
          },
        },
        host: {
          include: {
            profile: {
              select: {
                fullName: true,
                username: true,
                timeZone: true,
              },
            },
          },
        },
        practitioner: {
          select: {
            name: true,
            title: true,
          },
        },
      },
    });

    if (!booking) return null;

    return {
      id: booking.id,
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      guestPhone: booking.guestPhone,
      patientType: booking.patientType,
      status: booking.status,
      confirmedByGuest: booking.confirmedByGuest,
      startTime: booking.startTime.toISOString(),
      endTime: booking.endTime.toISOString(),
      guestTimeZone: booking.guestTimeZone,
      meetingLink: booking.meetingLink,
      appointmentType: booking.appointmentType,
      hostName: booking.host.profile?.fullName || "Health Provider",
      hostUsername: booking.host.profile?.username || "clinic",
      practitioner: booking.practitioner,
      note: "Your data is private. Medical details are never exposed publicly.",
    };
  }
}
