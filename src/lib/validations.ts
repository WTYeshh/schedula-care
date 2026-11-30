import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters long"),
  fullName: z.string().min(2, "Full name or Clinic name must be at least 2 characters"),
  username: z
    .string()
    .min(3, "Practice slug must be at least 3 characters")
    .max(30, "Practice slug must not exceed 30 characters")
    .regex(/^[a-zA-Z0-9_-]+$/, "Slug can only contain letters, numbers, hyphens, and underscores"),
  timeZone: z.string().optional().default("UTC"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const appointmentTypeSchema = z.object({
  title: z.string().min(2, "Title is required").max(100),
  slug: z.string().optional(),
  description: z.string().max(1000).optional(),
  duration: z.coerce.number().min(5, "Duration must be at least 5 minutes").max(720),
  bufferTimeMinutes: z.coerce.number().min(0).max(120).default(10),
  price: z.coerce.number().min(0).optional().default(0),
  mode: z.enum(["IN_PERSON", "ONLINE"]).default("IN_PERSON"),
  locationType: z.string().default("IN_PERSON"),
  locationDetails: z.string().max(255).optional(),
  color: z.string().default("#000000"),
  isActive: z.boolean().default(true),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).optional(),
  username: z
    .string()
    .min(3)
    .max(30)
    .regex(/^[a-zA-Z0-9_-]+$/)
    .optional(),
  bio: z.string().max(1000).optional(),
  profileImage: z.string().url().optional().or(z.literal("")),
  timeZone: z.string().optional(),
  bufferTimeMinutes: z.coerce.number().min(0).max(120).optional(),
  minNoticeHours: z.coerce.number().min(0).max(168).optional(),
  maxNoticeDays: z.coerce.number().min(1).max(365).optional(),
});

export const publicBookingSchema = z.object({
  appointmentTypeId: z.string().uuid("Invalid appointment type"),
  practitionerId: z.string().uuid("Invalid practitioner").optional().nullable(),
  guestName: z.string().min(2, "Full name must be at least 2 characters"),
  guestEmail: z.string().email("Invalid email address"),
  guestPhone: z.string().min(5, "Contact phone number is required").max(30),
  visitReason: z.string().min(2, "Reason for visit is required").max(1000),
  patientType: z.enum(["NEW", "RETURNING"]).default("NEW"),
  privacyConsent: z.boolean().refine((val) => val === true, {
    message: "You must consent to privacy terms before booking",
  }),
  guestNotes: z.string().max(1000).optional().nullable(),
  guestTimeZone: z.string().default("UTC"),
  startTime: z.string().datetime({ message: "Invalid ISO datetime string" }),
  idempotencyKey: z.string().optional(),
});

export const timeBlockSchema = z.object({
  practitionerId: z.string().uuid().optional().nullable(),
  title: z.string().min(2, "Title is required"),
  type: z.enum(["BREAK", "LEAVE", "EMERGENCY"]).default("BREAK"),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  notes: z.string().optional().nullable(),
});

export const waitlistSchema = z.object({
  appointmentTypeId: z.string().uuid(),
  patientName: z.string().min(2),
  patientEmail: z.string().email(),
  patientPhone: z.string().optional(),
  notes: z.string().optional(),
});
