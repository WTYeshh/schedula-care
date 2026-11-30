import { getKafkaProducer } from "@/lib/kafka";
import {
  KAFKA_TOPICS,
  AppointmentCreatedEvent,
  AppointmentCancelledEvent,
  AppointmentReminderEvent,
  WaitlistSlotOfferedEvent,
  AppointmentCreatedPayload,
  AppointmentCancelledPayload,
  AppointmentReminderPayload,
  WaitlistSlotOfferedPayload,
} from "@/contracts/events";

export class KafkaService {
  static async publishAppointmentCreated(
    payload: AppointmentCreatedPayload
  ): Promise<boolean> {
    const event: AppointmentCreatedEvent = {
      eventId: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      eventType: KAFKA_TOPICS.APPOINTMENT_CREATED,
      timestamp: new Date().toISOString(),
      version: "1.0",
      payload,
    };

    try {
      const producer = await getKafkaProducer();
      await producer.send({
        topic: KAFKA_TOPICS.APPOINTMENT_CREATED,
        messages: [
          {
            key: payload.bookingId,
            value: JSON.stringify(event),
            headers: {
              eventType: KAFKA_TOPICS.APPOINTMENT_CREATED,
              hostId: payload.hostId,
              timestamp: event.timestamp,
            },
          },
        ],
      });
      console.log(`[Aiven Kafka] Published appointment-created event for booking ${payload.bookingId}`);
      return true;
    } catch (error: any) {
      console.warn(`[Aiven Kafka] Failed to publish appointment-created event:`, error.message);
      return false;
    }
  }

  static async publishAppointmentCancelled(
    payload: AppointmentCancelledPayload
  ): Promise<boolean> {
    const event: AppointmentCancelledEvent = {
      eventId: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      eventType: KAFKA_TOPICS.APPOINTMENT_CANCELLED,
      timestamp: new Date().toISOString(),
      version: "1.0",
      payload,
    };

    try {
      const producer = await getKafkaProducer();
      await producer.send({
        topic: KAFKA_TOPICS.APPOINTMENT_CANCELLED,
        messages: [
          {
            key: payload.bookingId,
            value: JSON.stringify(event),
            headers: {
              eventType: KAFKA_TOPICS.APPOINTMENT_CANCELLED,
              hostId: payload.hostId,
              timestamp: event.timestamp,
            },
          },
        ],
      });
      console.log(`[Aiven Kafka] Published appointment-cancelled event for booking ${payload.bookingId}`);
      return true;
    } catch (error: any) {
      console.warn(`[Aiven Kafka] Failed to publish appointment-cancelled event:`, error.message);
      return false;
    }
  }

  static async publishAppointmentReminder(
    payload: AppointmentReminderPayload
  ): Promise<boolean> {
    const topic = payload.reminderType === "24H"
      ? KAFKA_TOPICS.APPOINTMENT_REMINDER_24H
      : KAFKA_TOPICS.APPOINTMENT_REMINDER_1H;

    const event: AppointmentReminderEvent = {
      eventId: `evt_rem_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      eventType: topic,
      timestamp: new Date().toISOString(),
      version: "1.0",
      payload,
    };

    try {
      const producer = await getKafkaProducer();
      await producer.send({
        topic,
        messages: [
          {
            key: payload.bookingId,
            value: JSON.stringify(event),
            headers: {
              eventType: topic,
              bookingId: payload.bookingId,
              timestamp: event.timestamp,
            },
          },
        ],
      });
      console.log(`[Aiven Kafka] Published ${topic} reminder event for booking ${payload.bookingId}`);
      return true;
    } catch (error: any) {
      console.warn(`[Aiven Kafka] Failed to publish reminder event:`, error.message);
      return false;
    }
  }

  static async publishWaitlistSlotOffered(
    payload: WaitlistSlotOfferedPayload
  ): Promise<boolean> {
    const event: WaitlistSlotOfferedEvent = {
      eventId: `evt_wait_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      eventType: KAFKA_TOPICS.WAITLIST_SLOT_OFFERED,
      timestamp: new Date().toISOString(),
      version: "1.0",
      payload,
    };

    try {
      const producer = await getKafkaProducer();
      await producer.send({
        topic: KAFKA_TOPICS.WAITLIST_SLOT_OFFERED,
        messages: [
          {
            key: payload.waitlistEntryId,
            value: JSON.stringify(event),
            headers: {
              eventType: KAFKA_TOPICS.WAITLIST_SLOT_OFFERED,
              timestamp: event.timestamp,
            },
          },
        ],
      });
      console.log(`[Aiven Kafka] Published waitlist-slot-offered event for entry ${payload.waitlistEntryId}`);
      return true;
    } catch (error: any) {
      console.warn(`[Aiven Kafka] Failed to publish waitlist event:`, error.message);
      return false;
    }
  }
}
