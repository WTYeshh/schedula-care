export const KAFKA_TOPICS = {
  APPOINTMENT_CREATED: "appointment-created",
  APPOINTMENT_CANCELLED: "appointment-cancelled",
  APPOINTMENT_REMINDER_24H: "appointment-reminder-24h",
  APPOINTMENT_REMINDER_1H: "appointment-reminder-1h",
  WAITLIST_SLOT_OFFERED: "waitlist-slot-offered",
} as const;

export const KAFKA_CONSUMER_GROUPS = {
  NOTIFICATION_SERVICE: "notification-service",
} as const;

export interface AppointmentCreatedPayload {
  bookingId: string;
  appointmentTypeId: string;
  appointmentTitle: string;
  duration: number;
  price?: number | null;
  mode?: string;
  hostId: string;
  hostName: string;
  hostEmail: string;
  hostTimeZone: string;
  practitionerName?: string | null;
  guestName: string;
  guestEmail: string;
  guestPhone?: string | null;
  visitReason?: string | null;
  patientType?: "NEW" | "RETURNING";
  guestNotes?: string | null;
  guestTimeZone: string;
  startTime: string; // ISO 8601 UTC
  endTime: string;   // ISO 8601 UTC
  meetingLink?: string | null;
  confirmUrl?: string;
  cancelUrl?: string;
}

export interface AppointmentCancelledPayload {
  bookingId: string;
  appointmentTypeId: string;
  appointmentTitle: string;
  hostId: string;
  hostName: string;
  hostEmail: string;
  guestName: string;
  guestEmail: string;
  startTime: string; // ISO 8601 UTC
  endTime: string;   // ISO 8601 UTC
  cancelledBy: "HOST" | "GUEST" | "SYSTEM";
  cancellationReason?: string | null;
}

export interface AppointmentReminderPayload {
  bookingId: string;
  reminderType: "24H" | "1H";
  appointmentTitle: string;
  duration: number;
  hostName: string;
  practitionerName?: string | null;
  guestName: string;
  guestEmail: string;
  guestPhone?: string | null;
  startTime: string; // ISO 8601 UTC
  endTime: string;
  guestTimeZone: string;
  confirmUrl: string;
  cancelUrl: string;
}

export interface WaitlistSlotOfferedPayload {
  waitlistEntryId: string;
  appointmentTypeId: string;
  appointmentTitle: string;
  patientName: string;
  patientEmail: string;
  patientPhone?: string | null;
  offeredSlotStart: string; // ISO 8601 UTC
  offeredSlotEnd: string;
  claimUrl: string;
}

export interface KafkaDomainEvent<T> {
  eventId: string;
  eventType: string;
  timestamp: string;
  version: "1.0";
  payload: T;
}

export type AppointmentCreatedEvent = KafkaDomainEvent<AppointmentCreatedPayload>;
export type AppointmentCancelledEvent = KafkaDomainEvent<AppointmentCancelledPayload>;
export type AppointmentReminderEvent = KafkaDomainEvent<AppointmentReminderPayload>;
export type WaitlistSlotOfferedEvent = KafkaDomainEvent<WaitlistSlotOfferedPayload>;
