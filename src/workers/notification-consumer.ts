import "dotenv/config";
import { prisma } from "../lib/prisma";
import { createKafkaConsumer } from "../lib/kafka";
import {
  KAFKA_TOPICS,
  KAFKA_CONSUMER_GROUPS,
  AppointmentCreatedPayload,
  AppointmentCancelledPayload,
  AppointmentReminderPayload,
  WaitlistSlotOfferedPayload,
} from "../contracts/events";
import { NotificationStatus } from "@prisma/client";

async function handleAppointmentCreated(payload: AppointmentCreatedPayload) {
  console.log(`\n========================================================`);
  console.log(`[Notification Service] Processing APPOINTMENT_CREATED`);
  console.log(`  Booking ID   : ${payload.bookingId}`);
  console.log(`  Appointment  : ${payload.appointmentTitle} (${payload.duration}m, ${payload.mode || "IN_PERSON"})`);
  console.log(`  Host/Clinic  : ${payload.hostName} <${payload.hostEmail}>`);
  console.log(`  Practitioner : ${payload.practitionerName || "Practice Team"}`);
  console.log(`  Patient      : ${payload.guestName} <${payload.guestEmail}> (${payload.guestPhone || "No Phone"})`);
  console.log(`  Reason       : ${payload.visitReason || "General Visit"}`);
  console.log(`  Start Time   : ${payload.startTime}`);
  console.log(`========================================================\n`);

  // 1. Send confirmation to Patient
  try {
    await prisma.notificationLog.create({
      data: {
        bookingId: payload.bookingId,
        recipientEmail: payload.guestEmail,
        notificationType: "APPOINTMENT_CONFIRMATION_PATIENT",
        channel: "EMAIL",
        status: NotificationStatus.SENT,
        payload: {
          subject: `Confirmed: ${payload.appointmentTitle} with ${payload.practitionerName || payload.hostName}`,
          body: `Hi ${payload.guestName},\n\nYour appointment "${payload.appointmentTitle}" with ${payload.practitionerName || payload.hostName} is confirmed for ${payload.startTime} (${payload.guestTimeZone}).\n\nMode: ${payload.mode || "IN_PERSON"}\n${payload.meetingLink ? `Meeting Link: ${payload.meetingLink}\n` : ""}\nNeed to change? Cancel or reschedule here: ${payload.cancelUrl || "/book/confirmation/" + payload.bookingId}`,
          details: payload,
        } as any,
      },
    });
    console.log(`[Notification Service] Sent patient confirmation email to: ${payload.guestEmail}`);
  } catch (err: any) {
    console.error(`[Notification Service] Failed to log patient notification:`, err.message);
  }

  // 2. Send notice to Provider / Clinic
  try {
    await prisma.notificationLog.create({
      data: {
        bookingId: payload.bookingId,
        recipientEmail: payload.hostEmail,
        notificationType: "APPOINTMENT_NOTICE_CLINIC",
        channel: "EMAIL",
        status: NotificationStatus.SENT,
        payload: {
          subject: `New Patient Booking: ${payload.guestName} - ${payload.appointmentTitle}`,
          body: `New appointment scheduled:\nPatient: ${payload.guestName} (${payload.guestEmail}, ${payload.guestPhone || "N/A"})\nType: ${payload.appointmentTitle}\nTime: ${payload.startTime}\nReason: ${payload.visitReason || "Not provided"}`,
          details: payload,
        } as any,
      },
    });
    console.log(`[Notification Service] Sent clinic alert email to: ${payload.hostEmail}`);
  } catch (err: any) {
    console.error(`[Notification Service] Failed to log clinic notification:`, err.message);
  }
}

async function handleAppointmentCancelled(payload: AppointmentCancelledPayload) {
  console.log(`\n========================================================`);
  console.log(`[Notification Service] Processing APPOINTMENT_CANCELLED`);
  console.log(`  Booking ID   : ${payload.bookingId}`);
  console.log(`  Appointment  : ${payload.appointmentTitle}`);
  console.log(`  Cancelled By : ${payload.cancelledBy}`);
  console.log(`  Reason       : ${payload.cancellationReason || "None"}`);
  console.log(`========================================================\n`);

  // 1. Send cancellation notice to Patient
  try {
    await prisma.notificationLog.create({
      data: {
        bookingId: payload.bookingId,
        recipientEmail: payload.guestEmail,
        notificationType: "APPOINTMENT_CANCELLED_PATIENT",
        channel: "EMAIL",
        status: NotificationStatus.SENT,
        payload: {
          subject: `Cancelled: ${payload.appointmentTitle} with ${payload.hostName}`,
          body: `Hi ${payload.guestName},\n\nYour appointment "${payload.appointmentTitle}" scheduled for ${payload.startTime} has been cancelled.\nReason: ${payload.cancellationReason || "No reason specified."}`,
          details: payload,
        } as any,
      },
    });
    console.log(`[Notification Service] Sent patient cancellation notice to: ${payload.guestEmail}`);
  } catch (err: any) {
    console.error(`[Notification Service] Failed to log patient cancellation:`, err.message);
  }

  // 2. Send cancellation notice to Clinic
  try {
    await prisma.notificationLog.create({
      data: {
        bookingId: payload.bookingId,
        recipientEmail: payload.hostEmail,
        notificationType: "APPOINTMENT_CANCELLED_CLINIC",
        channel: "EMAIL",
        status: NotificationStatus.SENT,
        payload: {
          subject: `Booking Cancelled: ${payload.guestName} - ${payload.appointmentTitle}`,
          body: `The appointment for ${payload.guestName} at ${payload.startTime} was cancelled by ${payload.cancelledBy}.\nReason: ${payload.cancellationReason || "None"}`,
          details: payload,
        } as any,
      },
    });
    console.log(`[Notification Service] Sent clinic cancellation notice to: ${payload.hostEmail}`);
  } catch (err: any) {
    console.error(`[Notification Service] Failed to log clinic cancellation:`, err.message);
  }
}

async function handleAppointmentReminder(payload: AppointmentReminderPayload) {
  console.log(`\n========================================================`);
  console.log(`[Notification Service] Processing APPOINTMENT_REMINDER_${payload.reminderType}`);
  console.log(`  Booking ID   : ${payload.bookingId}`);
  console.log(`  Patient      : ${payload.guestName} <${payload.guestEmail}>`);
  console.log(`  Appointment  : ${payload.appointmentTitle}`);
  console.log(`  Time         : ${payload.startTime}`);
  console.log(`  Confirm URL  : ${payload.confirmUrl}`);
  console.log(`  Cancel URL   : ${payload.cancelUrl}`);
  console.log(`========================================================\n`);

  try {
    await prisma.notificationLog.create({
      data: {
        bookingId: payload.bookingId,
        recipientEmail: payload.guestEmail,
        notificationType: `REMINDER_${payload.reminderType}_PATIENT`,
        channel: "EMAIL",
        status: NotificationStatus.SENT,
        payload: {
          subject: `Reminder (${payload.reminderType} before): ${payload.appointmentTitle} with ${payload.practitionerName || payload.hostName}`,
          body: `Hi ${payload.guestName},\n\nThis is a reminder for your upcoming session "${payload.appointmentTitle}" on ${payload.startTime} (${payload.guestTimeZone}).\n\nPlease confirm your attendance:\n[Confirm Appointment]: ${payload.confirmUrl}\n\nNeed to cancel or reschedule?\n[Cancel Appointment]: ${payload.cancelUrl}`,
          details: payload,
        } as any,
      },
    });
    console.log(`[Notification Service] Sent ${payload.reminderType} reminder to: ${payload.guestEmail}`);
  } catch (err: any) {
    console.error(`[Notification Service] Failed to log reminder notification:`, err.message);
  }
}

async function handleWaitlistSlotOffered(payload: WaitlistSlotOfferedPayload) {
  console.log(`\n========================================================`);
  console.log(`[Notification Service] Processing WAITLIST_SLOT_OFFERED`);
  console.log(`  Waitlist ID  : ${payload.waitlistEntryId}`);
  console.log(`  Patient      : ${payload.patientName} <${payload.patientEmail}>`);
  console.log(`  Freed Slot   : ${payload.offeredSlotStart} to ${payload.offeredSlotEnd}`);
  console.log(`  Claim URL    : ${payload.claimUrl}`);
  console.log(`========================================================\n`);

  try {
    await prisma.notificationLog.create({
      data: {
        recipientEmail: payload.patientEmail,
        notificationType: "WAITLIST_SLOT_OFFERED",
        channel: "EMAIL",
        status: NotificationStatus.SENT,
        payload: {
          subject: `A slot opened up! Claim your appointment: ${payload.appointmentTitle}`,
          body: `Hi ${payload.patientName},\n\nA previously booked time slot just became available for "${payload.appointmentTitle}" on ${payload.offeredSlotStart}.\n\nClick below to claim this slot immediately:\n${payload.claimUrl}`,
          details: payload,
        } as any,
      },
    });
    console.log(`[Notification Service] Sent waitlist opening offer to: ${payload.patientEmail}`);
  } catch (err: any) {
    console.error(`[Notification Service] Failed to log waitlist notification:`, err.message);
  }
}

async function startNotificationConsumer() {
  console.log("[Notification Service] Starting Health & Wellness Kafka Notification Consumer...");
  console.log(`[Notification Service] Consumer Group: ${KAFKA_CONSUMER_GROUPS.NOTIFICATION_SERVICE}`);

  const consumer = createKafkaConsumer(KAFKA_CONSUMER_GROUPS.NOTIFICATION_SERVICE);

  await consumer.connect();
  console.log("[Notification Service] Consumer connected to Aiven Kafka broker.");

  await consumer.subscribe({
    topics: [
      KAFKA_TOPICS.APPOINTMENT_CREATED,
      KAFKA_TOPICS.APPOINTMENT_CANCELLED,
      KAFKA_TOPICS.APPOINTMENT_REMINDER_24H,
      KAFKA_TOPICS.APPOINTMENT_REMINDER_1H,
      KAFKA_TOPICS.WAITLIST_SLOT_OFFERED,
    ],
    fromBeginning: false,
  });

  console.log(`[Notification Service] Subscribed to health appointment and reminder topics.`);

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      try {
        const rawValue = message.value?.toString();
        if (!rawValue) return;

        console.log(`[Notification Service] Received message from ${topic} [partition ${partition}]`);
        const parsed = JSON.parse(rawValue);
        const payload = parsed.payload || parsed;

        if (topic === KAFKA_TOPICS.APPOINTMENT_CREATED) {
          await handleAppointmentCreated(payload);
        } else if (topic === KAFKA_TOPICS.APPOINTMENT_CANCELLED) {
          await handleAppointmentCancelled(payload);
        } else if (
          topic === KAFKA_TOPICS.APPOINTMENT_REMINDER_24H ||
          topic === KAFKA_TOPICS.APPOINTMENT_REMINDER_1H
        ) {
          await handleAppointmentReminder(payload);
        } else if (topic === KAFKA_TOPICS.WAITLIST_SLOT_OFFERED) {
          await handleWaitlistSlotOffered(payload);
        }
      } catch (err: any) {
        console.error(`[Notification Service] Error processing message from topic ${topic}:`, err);
      }
    },
  });

  const shutdown = async () => {
    console.log("\n[Notification Service] Disconnecting consumer...");
    await consumer.disconnect();
    console.log("[Notification Service] Consumer disconnected cleanly.");
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startNotificationConsumer().catch((err) => {
  console.error("[Notification Service] Consumer encountered fatal error:", err);
  process.exit(1);
});
