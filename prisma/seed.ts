import "dotenv/config";
import { PrismaClient, BookingStatus, NotificationStatus, OutboxStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting Schedula Health & Wellness database seed...");

  // 1. Clean existing records (in reverse relation order)
  await prisma.waitlistEntry.deleteMany();
  await prisma.timeBlock.deleteMany();
  await prisma.practitionerSchedule.deleteMany();
  await prisma.notificationLog.deleteMany();
  await prisma.outboxEvent.deleteMany();
  await prisma.bookingHistory.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.practitioner.deleteMany();
  await prisma.unavailableDate.deleteMany();
  await prisma.availabilityBreak.deleteMany();
  await prisma.availabilityRule.deleteMany();
  await prisma.appointmentType.deleteMany();
  await prisma.userProfile.deleteMany();
  await prisma.user.deleteMany();

  console.log("🧹 Cleaned existing tables.");

  // 2. Create Demo Clinic Host User (/book/demo-clinic)
  const passwordHash = await bcrypt.hash("password123", 10);

  const clinicUser = await prisma.user.create({
    data: {
      email: "clinic@schedula.io",
      passwordHash,
      role: "HOST",
      profile: {
        create: {
          fullName: "Apex Integrative Health & Wellness Clinic",
          username: "demo-clinic",
          bio: "Comprehensive multi-specialty wellness practice offering clinical family medicine, physical therapy, licensed counseling, athletic conditioning, and mindful yoga flow.",
          timeZone: "America/New_York",
          bufferTimeMinutes: 10,
          minNoticeHours: 2,
          maxNoticeDays: 60,
        },
      },
    },
    include: {
      profile: true,
    },
  });

  console.log(`🏥 Created Sample Clinic: ${clinicUser.email} (@${clinicUser.profile?.username})`);

  // 3. Create Multi-Specialty Practitioners per Practice
  const pPhysician = await prisma.practitioner.create({
    data: {
      userId: clinicUser.id,
      name: "Dr. Sarah Jenkins, MD",
      title: "Lead Family Physician & Functional Medicine Specialist",
      email: "sarah.jenkins@apexhealth.io",
      phone: "+1 (555) 234-8901",
      bio: "15+ years in preventative healthcare, metabolic health, and diagnostic screening.",
      schedules: {
        create: [1, 2, 3, 4, 5].map((day) => ({
          dayOfWeek: day,
          startTime: "08:30",
          endTime: "16:30",
          isEnabled: true,
        })),
      },
    },
  });

  const pPhysicalTherapist = await prisma.practitioner.create({
    data: {
      userId: clinicUser.id,
      name: "Michael Chen, DPT",
      title: "Doctor of Physical Therapy & Athletic Trainer",
      email: "michael.chen@apexhealth.io",
      phone: "+1 (555) 234-8902",
      bio: "Specializing in sports injury recovery, musculoskeletal rehabilitation, and biomechanics.",
      schedules: {
        create: [1, 2, 3, 4, 5].map((day) => ({
          dayOfWeek: day,
          startTime: "09:00",
          endTime: "17:00",
          isEnabled: true,
        })),
      },
    },
  });

  const pTherapist = await prisma.practitioner.create({
    data: {
      userId: clinicUser.id,
      name: "Elena Rostova, LMFT",
      title: "Licensed Integrative Psychotherapist",
      email: "elena.rostova@apexhealth.io",
      phone: "+1 (555) 234-8903",
      bio: "Cognitive behavioral therapy, mindfulness-based stress reduction, and counseling.",
      schedules: {
        create: [1, 2, 3, 4].map((day) => ({
          dayOfWeek: day,
          startTime: "10:00",
          endTime: "18:00",
          isEnabled: true,
        })),
      },
    },
  });

  const pYogaInstructor = await prisma.practitioner.create({
    data: {
      userId: clinicUser.id,
      name: "Maya Patel, RYT-500",
      title: "Mindful Yoga & Restorative Breathwork Instructor",
      email: "maya.patel@apexhealth.io",
      phone: "+1 (555) 234-8904",
      bio: "Guiding mindful vinyasa flow, pranayama, and mobility conditioning.",
      schedules: {
        create: [1, 3, 5, 6].map((day) => ({
          dayOfWeek: day,
          startTime: "07:30",
          endTime: "15:30",
          isEnabled: true,
        })),
      },
    },
  });

  console.log("👩‍⚕️ Created 4 multi-disciplinary practitioners with individual schedules.");

  // 4. Practice-Wide Weekly Availability & Lunch Breaks
  const weekdays = [
    { day: 1, name: "Monday", isEnabled: true },
    { day: 2, name: "Tuesday", isEnabled: true },
    { day: 3, name: "Wednesday", isEnabled: true },
    { day: 4, name: "Thursday", isEnabled: true },
    { day: 5, name: "Friday", isEnabled: true },
    { day: 6, name: "Saturday", isEnabled: true },
    { day: 0, name: "Sunday", isEnabled: false },
  ];

  for (const day of weekdays) {
    const rule = await prisma.availabilityRule.create({
      data: {
        userId: clinicUser.id,
        dayOfWeek: day.day,
        startTime: "08:30",
        endTime: "17:30",
        isEnabled: day.isEnabled,
      },
    });

    if (day.isEnabled) {
      await prisma.availabilityBreak.create({
        data: {
          availabilityRuleId: rule.id,
          startTime: "12:30",
          endTime: "13:30",
          label: "Clinic Lunch & Staff Charting",
        },
      });
    }
  }

  // 5. Time Blocks (Breaks, Leave, and Emergencies)
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const emergencyBlockStart = new Date(tomorrow);
  emergencyBlockStart.setHours(13, 30, 0, 0);
  const emergencyBlockEnd = new Date(tomorrow);
  emergencyBlockEnd.setHours(15, 0, 0, 0);

  await prisma.timeBlock.create({
    data: {
      userId: clinicUser.id,
      practitionerId: pPhysician.id,
      title: "Hospital Emergency Coverage & Triage",
      type: "EMERGENCY",
      startTime: emergencyBlockStart,
      endTime: emergencyBlockEnd,
      notes: "On-call emergency triage duty at local medical center.",
    },
  });

  const leaveBlockStart = new Date(tomorrow);
  leaveBlockStart.setDate(leaveBlockStart.getDate() + 7);
  leaveBlockStart.setHours(9, 0, 0, 0);
  const leaveBlockEnd = new Date(leaveBlockStart);
  leaveBlockEnd.setHours(17, 0, 0, 0);

  await prisma.timeBlock.create({
    data: {
      userId: clinicUser.id,
      practitionerId: pPhysicalTherapist.id,
      title: "Annual Sports Medicine Symposium",
      type: "LEAVE",
      startTime: leaveBlockStart,
      endTime: leaveBlockEnd,
      notes: "Presenting continuing education lecture on tendon rehabilitation.",
    },
  });

  console.log("⛔ Created realistic emergency and staff leave time blocks.");

  // 6. Appointment Types (The 5 requested health & wellness presets)
  const typeGeneral = await prisma.appointmentType.create({
    data: {
      userId: clinicUser.id,
      title: "General Consultation",
      slug: "general-consultation",
      description: "Comprehensive 30-minute clinical consultation, initial patient intake, and functional health evaluation.",
      duration: 30,
      bufferTimeMinutes: 10,
      price: 150,
      mode: "IN_PERSON",
      locationType: "IN_PERSON",
      locationDetails: "Exam Room 102, Apex Integrative Clinic",
      color: "#000000",
      isActive: true,
    },
  });

  const typeFollowUp = await prisma.appointmentType.create({
    data: {
      userId: clinicUser.id,
      title: "Follow-up",
      slug: "follow-up",
      description: "Focused 15-minute telehealth follow-up for diagnostic review, lab results, and treatment updates.",
      duration: 15,
      bufferTimeMinutes: 5,
      price: 75,
      mode: "ONLINE",
      locationType: "GOOGLE_MEET",
      locationDetails: "https://meet.google.com/apex-telehealth-followup",
      color: "#000000",
      isActive: true,
    },
  });

  const typeTherapy = await prisma.appointmentType.create({
    data: {
      userId: clinicUser.id,
      title: "Therapy Session",
      slug: "therapy-session",
      description: "50-minute individual psychotherapy, counseling, or stress-management therapy session.",
      duration: 50,
      bufferTimeMinutes: 10,
      price: 180,
      mode: "IN_PERSON",
      locationType: "IN_PERSON",
      locationDetails: "Consultation Suite B, Apex Wellness Wing",
      color: "#000000",
      isActive: true,
    },
  });

  const typeTraining = await prisma.appointmentType.create({
    data: {
      userId: clinicUser.id,
      title: "Personal Training",
      slug: "personal-training",
      description: "60-minute functional athletic conditioning, mobility, injury rehab, and posture training.",
      duration: 60,
      bufferTimeMinutes: 15,
      price: 110,
      mode: "IN_PERSON",
      locationType: "IN_PERSON",
      locationDetails: "Athletic Conditioning Lab & Gym",
      color: "#000000",
      isActive: true,
    },
  });

  const typeYoga = await prisma.appointmentType.create({
    data: {
      userId: clinicUser.id,
      title: "Group Class",
      slug: "group-class",
      description: "60-minute mindful yoga flow, guided breathwork, and restorative movement group class.",
      duration: 60,
      bufferTimeMinutes: 15,
      price: 35,
      mode: "IN_PERSON",
      locationType: "IN_PERSON",
      locationDetails: "Mind-Body Studio Room A",
      color: "#000000",
      isActive: true,
    },
  });

  console.log("🩺 Created all 5 health & wellness service presets.");

  // 7. Realistic Bookings with Intake Data
  const now = new Date();

  // Booking 1: Tomorrow at 09:30 AM (Upcoming, Confirmed by Patient)
  const b1Start = new Date(tomorrow);
  b1Start.setHours(9, 30, 0, 0);
  const b1End = new Date(b1Start.getTime() + 30 * 60 * 1000);

  const b1 = await prisma.booking.create({
    data: {
      appointmentTypeId: typeGeneral.id,
      hostId: clinicUser.id,
      practitionerId: pPhysician.id,
      guestName: "Jordan Hayes",
      guestEmail: "jordan.hayes@example.com",
      guestPhone: "+1 (555) 782-1190",
      visitReason: "Annual comprehensive physical exam and routine metabolic blood panel.",
      patientType: "NEW",
      privacyConsent: true,
      confirmedByGuest: true, // 1-click confirmed
      guestNotes: "Family history of hypertension. No known drug allergies.",
      guestTimeZone: "America/New_York",
      startTime: b1Start,
      endTime: b1End,
      status: BookingStatus.CONFIRMED,
      meetingLink: "Exam Room 102",
      reminder24hSent: true,
    },
  });

  // Booking 2: Tomorrow at 11:00 AM (Follow-up Telehealth)
  const b2Start = new Date(tomorrow);
  b2Start.setHours(11, 0, 0, 0);
  const b2End = new Date(b2Start.getTime() + 15 * 60 * 1000);

  const b2 = await prisma.booking.create({
    data: {
      appointmentTypeId: typeFollowUp.id,
      hostId: clinicUser.id,
      practitionerId: pPhysician.id,
      guestName: "Morgan Reed",
      guestEmail: "morgan.reed@example.com",
      guestPhone: "+1 (555) 438-9921",
      visitReason: "Review MRI imaging results for right knee meniscus.",
      patientType: "RETURNING",
      privacyConsent: true,
      confirmedByGuest: false,
      guestNotes: "Currently icing twice daily as instructed.",
      guestTimeZone: "America/New_York",
      startTime: b2Start,
      endTime: b2End,
      status: BookingStatus.CONFIRMED,
      meetingLink: "https://meet.google.com/apex-telehealth-followup",
      reminder24hSent: true,
    },
  });

  // Booking 3: Today at 15:00 PM (Therapy Session)
  const today3pm = new Date(now);
  today3pm.setHours(15, 0, 0, 0);
  const today350pm = new Date(today3pm.getTime() + 50 * 60 * 1000);

  const b3 = await prisma.booking.create({
    data: {
      appointmentTypeId: typeTherapy.id,
      hostId: clinicUser.id,
      practitionerId: pTherapist.id,
      guestName: "Taylor Smith",
      guestEmail: "taylor.smith@example.com",
      guestPhone: "+1 (555) 301-4455",
      visitReason: "Managing acute career burnout and insomnia anxiety.",
      patientType: "RETURNING",
      privacyConsent: true,
      confirmedByGuest: true,
      guestNotes: "Completed breathing journal exercises.",
      guestTimeZone: "America/New_York",
      startTime: today3pm,
      endTime: today350pm,
      status: BookingStatus.CONFIRMED,
      meetingLink: "Consultation Suite B",
    },
  });

  // Booking 4: Yesterday (Completed Personal Training)
  const yesterday10am = new Date(now);
  yesterday10am.setDate(yesterday10am.getDate() - 1);
  yesterday10am.setHours(10, 0, 0, 0);
  const yesterday11am = new Date(yesterday10am.getTime() + 60 * 60 * 1000);

  await prisma.booking.create({
    data: {
      appointmentTypeId: typeTraining.id,
      hostId: clinicUser.id,
      practitionerId: pPhysicalTherapist.id,
      guestName: "Sam Rivera",
      guestEmail: "sam.rivera@example.com",
      guestPhone: "+1 (555) 672-8819",
      visitReason: "Rotator cuff strengthening and overhead mobility training.",
      patientType: "RETURNING",
      privacyConsent: true,
      confirmedByGuest: true,
      guestTimeZone: "America/New_York",
      startTime: yesterday10am,
      endTime: yesterday11am,
      status: BookingStatus.COMPLETED,
      meetingLink: "Athletic Conditioning Lab",
    },
  });

  // 8. Waitlist Sample
  await prisma.waitlistEntry.create({
    data: {
      appointmentTypeId: typeGeneral.id,
      hostId: clinicUser.id,
      patientName: "Casey Bennett",
      patientEmail: "casey.bennett@example.com",
      patientPhone: "+1 (555) 910-3320",
      notes: "Seeking earliest possible consultation for recurrent migraines.",
      status: "WAITING",
    },
  });

  // 9. Automated Reminder Notification Logs (24h & 1h)
  await prisma.notificationLog.create({
    data: {
      bookingId: b1.id,
      recipientEmail: b1.guestEmail,
      notificationType: "REMINDER_24H_PATIENT",
      channel: "EMAIL",
      status: NotificationStatus.SENT,
      payload: {
        subject: "Reminder: General Consultation tomorrow at 9:30 AM",
        patientName: b1.guestName,
        confirmUrl: `http://localhost:3000/book/confirmation/${b1.id}?action=confirm`,
        cancelUrl: `http://localhost:3000/book/confirmation/${b1.id}?action=cancel`,
      },
    },
  });

  await prisma.notificationLog.create({
    data: {
      bookingId: b3.id,
      recipientEmail: b3.guestEmail,
      notificationType: "REMINDER_1H_PATIENT",
      channel: "EMAIL",
      status: NotificationStatus.SENT,
      payload: {
        subject: "Reminder: Therapy Session in 1 hour with Elena Rostova",
        patientName: b3.guestName,
        confirmUrl: `http://localhost:3000/book/confirmation/${b3.id}?action=confirm`,
        cancelUrl: `http://localhost:3000/book/confirmation/${b3.id}?action=cancel`,
      },
    },
  });

  // 10. Outbox Events for Kafka
  await prisma.outboxEvent.create({
    data: {
      aggregateType: "BOOKING",
      aggregateId: b1.id,
      eventType: "appointment-created",
      payload: {
        bookingId: b1.id,
        appointmentTitle: typeGeneral.title,
        practitionerName: pPhysician.name,
        patientName: b1.guestName,
        guestEmail: b1.guestEmail,
        startTime: b1.startTime.toISOString(),
      },
      status: OutboxStatus.PUBLISHED,
      publishedAt: new Date(),
    },
  });

  console.log("📋 Seeded clinic bookings, intake data, waitlist, reminders, and Kafka outbox events.");
  console.log("🎉 Sample clinic /book/demo-clinic ready with realistic services!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
