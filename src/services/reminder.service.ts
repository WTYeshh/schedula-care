import { prisma } from "@/lib/prisma";
import { KafkaService } from "./kafka.service";
import { KAFKA_TOPICS, AppointmentReminderPayload } from "@/contracts/events";
import { OutboxStatus } from "@prisma/client";

export class ReminderService {
  /**
   * Scans confirmed appointments and triggers 24h and 1h automated reminders
   */
  static async dispatchDueReminders() {
    const now = new Date();
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const in1Hour = new Date(now.getTime() + 60 * 60 * 1000);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    const results = {
      reminders24hSent: 0,
      reminders1hSent: 0,
    };

    // 1. Process 24-Hour Reminders
    const due24h = await prisma.booking.findMany({
      where: {
        status: "CONFIRMED",
        reminder24hSent: false,
        startTime: {
          gt: now,
          lte: in24Hours,
        },
      },
      include: {
        appointmentType: true,
        host: { include: { profile: true } },
        practitioner: true,
      },
    });

    for (const booking of due24h) {
      const payload: AppointmentReminderPayload = {
        bookingId: booking.id,
        reminderType: "24H",
        appointmentTitle: booking.appointmentType.title,
        duration: booking.appointmentType.duration,
        hostName: booking.host.profile?.fullName || "Health Provider",
        practitionerName: booking.practitioner?.name || null,
        guestName: booking.guestName,
        guestEmail: booking.guestEmail,
        guestPhone: booking.guestPhone,
        startTime: booking.startTime.toISOString(),
        endTime: booking.endTime.toISOString(),
        guestTimeZone: booking.guestTimeZone,
        confirmUrl: `${appUrl}/book/confirmation/${booking.id}?action=confirm`,
        cancelUrl: `${appUrl}/book/confirmation/${booking.id}?action=cancel`,
      };

      // 1. Transactional Outbox
      await prisma.outboxEvent.create({
        data: {
          aggregateType: "BOOKING",
          aggregateId: booking.id,
          eventType: KAFKA_TOPICS.APPOINTMENT_REMINDER_24H,
          payload: payload as any,
          status: OutboxStatus.PENDING,
        },
      });

      // 2. Direct Kafka publication
      await KafkaService.publishAppointmentReminder(payload);

      // 3. Mark sent
      await prisma.booking.update({
        where: { id: booking.id },
        data: { reminder24hSent: true },
      });

      results.reminders24hSent++;
    }

    // 2. Process 1-Hour Reminders
    const due1h = await prisma.booking.findMany({
      where: {
        status: "CONFIRMED",
        reminder1hSent: false,
        startTime: {
          gt: now,
          lte: in1Hour,
        },
      },
      include: {
        appointmentType: true,
        host: { include: { profile: true } },
        practitioner: true,
      },
    });

    for (const booking of due1h) {
      const payload: AppointmentReminderPayload = {
        bookingId: booking.id,
        reminderType: "1H",
        appointmentTitle: booking.appointmentType.title,
        duration: booking.appointmentType.duration,
        hostName: booking.host.profile?.fullName || "Health Provider",
        practitionerName: booking.practitioner?.name || null,
        guestName: booking.guestName,
        guestEmail: booking.guestEmail,
        guestPhone: booking.guestPhone,
        startTime: booking.startTime.toISOString(),
        endTime: booking.endTime.toISOString(),
        guestTimeZone: booking.guestTimeZone,
        confirmUrl: `${appUrl}/book/confirmation/${booking.id}?action=confirm`,
        cancelUrl: `${appUrl}/book/confirmation/${booking.id}?action=cancel`,
      };

      await prisma.outboxEvent.create({
        data: {
          aggregateType: "BOOKING",
          aggregateId: booking.id,
          eventType: KAFKA_TOPICS.APPOINTMENT_REMINDER_1H,
          payload: payload as any,
          status: OutboxStatus.PENDING,
        },
      });

      await KafkaService.publishAppointmentReminder(payload);

      await prisma.booking.update({
        where: { id: booking.id },
        data: { reminder1hSent: true },
      });

      results.reminders1hSent++;
    }

    return results;
  }
}
