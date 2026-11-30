import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const collectionName = searchParams.get("name") || "appointments";
  const limit = Math.min(Number(searchParams.get("limit")) || 25, 100);

  try {
    // 1. Get summary counts for all collections
    const [
      appointmentsCount,
      practitionersCount,
      timeBlocksCount,
      waitlistCount,
      appointmentTypesCount,
      reminderLogsCount,
      allLogsCount,
      usersCount,
      outboxCount,
    ] = await Promise.all([
      prisma.booking.count().catch(() => 0),
      prisma.practitioner.count().catch(() => 0),
      prisma.timeBlock.count().catch(() => 0),
      prisma.waitlistEntry.count().catch(() => 0),
      prisma.appointmentType.count().catch(() => 0),
      prisma.notificationLog.count({
        where: {
          notificationType: {
            in: [
              "REMINDER_24H_PATIENT",
              "REMINDER_1H_PATIENT",
              "WAITLIST_SLOT_OFFERED",
              "APPOINTMENT_CONFIRMATION_PATIENT",
            ],
          },
        },
      }).catch(() => 0),
      prisma.notificationLog.count().catch(() => 0),
      prisma.user.count().catch(() => 0),
      prisma.outboxEvent.count().catch(() => 0),
    ]);

    // Unique patients count approximation
    const distinctEmails = await prisma.booking.groupBy({
      by: ["guestEmail"],
    }).catch(() => []);
    const patientsCount = distinctEmails.length;

    const collectionsSummary = [
      { name: "appointments", label: "Appointments", count: appointmentsCount },
      { name: "patients", label: "Patients", count: patientsCount },
      { name: "reminder_logs", label: "Reminder Logs", count: reminderLogsCount || allLogsCount },
      { name: "practitioners", label: "Practitioners", count: practitionersCount },
      { name: "time_blocks", label: "Time Blocks (Breaks/Leave/Emergencies)", count: timeBlocksCount },
      { name: "waitlist_entries", label: "Waitlist Entries", count: waitlistCount },
      { name: "appointment_types", label: "Services / Templates", count: appointmentTypesCount },
      { name: "outbox_events", label: "Kafka Outbox Events", count: outboxCount },
      { name: "users", label: "Practices / Users", count: usersCount },
    ];

    // 2. Fetch records for selected collection
    let records: any[] = [];

    switch (collectionName) {
      case "appointments":
      case "bookings":
        records = await prisma.booking.findMany({
          orderBy: { createdAt: "desc" },
          take: limit,
          include: {
            appointmentType: { select: { title: true, mode: true, price: true } },
            practitioner: { select: { name: true, title: true } },
          },
        });
        break;

      case "patients": {
        // Group patient visits
        const patientGroups = await prisma.booking.groupBy({
          by: ["guestEmail", "guestName"],
          _count: { id: true },
          _max: { startTime: true },
          orderBy: { _max: { startTime: "desc" } },
          take: limit,
        });

        // Enrich with phone and patient type from latest booking
        records = await Promise.all(
          patientGroups.map(async (pg) => {
            const latest = await prisma.booking.findFirst({
              where: { guestEmail: pg.guestEmail },
              orderBy: { startTime: "desc" },
              select: { guestPhone: true, patientType: true, visitReason: true, confirmedByGuest: true },
            });
            return {
              patientName: pg.guestName,
              patientEmail: pg.guestEmail,
              phone: latest?.guestPhone || "N/A",
              patientType: latest?.patientType || "NEW",
              totalVisits: pg._count.id,
              lastVisit: pg._max.startTime,
              primaryConcern: latest?.visitReason || "General Checkup",
              lastConfirmed: latest?.confirmedByGuest ? "Yes" : "Pending",
            };
          })
        );
        break;
      }

      case "reminder_logs":
        records = await prisma.notificationLog.findMany({
          where: {
            OR: [
              { notificationType: { contains: "REMINDER" } },
              { notificationType: { contains: "WAITLIST" } },
              { notificationType: { contains: "CONFIRMATION" } },
            ],
          },
          orderBy: { createdAt: "desc" },
          take: limit,
        });
        if (records.length === 0) {
          records = await prisma.notificationLog.findMany({
            orderBy: { createdAt: "desc" },
            take: limit,
          });
        }
        break;

      case "practitioners":
        records = await prisma.practitioner.findMany({
          orderBy: { createdAt: "asc" },
          take: limit,
          include: { schedules: true },
        });
        break;

      case "time_blocks":
        records = await prisma.timeBlock.findMany({
          orderBy: { startTime: "asc" },
          take: limit,
          include: { practitioner: { select: { name: true } } },
        });
        break;

      case "waitlist_entries":
        records = await prisma.waitlistEntry.findMany({
          orderBy: { createdAt: "desc" },
          take: limit,
          include: { appointmentType: { select: { title: true } } },
        });
        break;

      case "appointment_types":
        records = await prisma.appointmentType.findMany({
          orderBy: { createdAt: "desc" },
          take: limit,
        });
        break;

      case "outbox_events":
        records = await prisma.outboxEvent.findMany({
          orderBy: { createdAt: "desc" },
          take: limit,
        });
        break;

      case "users":
        records = await prisma.user.findMany({
          orderBy: { createdAt: "desc" },
          take: limit,
          select: { id: true, email: true, role: true, createdAt: true, updatedAt: true },
        });
        break;

      default:
        records = [];
    }

    return NextResponse.json({
      success: true,
      selected: collectionName,
      summary: collectionsSummary,
      count: records.length,
      records,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load database collections" },
      { status: 500 }
    );
  }
}
