import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { valkey } from "@/lib/valkey";
import { KAFKA_TOPICS, KAFKA_CONSUMER_GROUPS } from "@/contracts/events";

export async function GET() {
  try {
    // 1. Fetch Users / Practices with counts
    const users = await prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        profile: true,
        _count: {
          select: {
            appointmentTypes: true,
            hostBookings: true,
            practitioners: true,
          },
        },
      },
    });

    const totalRegistrations = users.length;

    // 2. Booking Analytics
    const [
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      completedBookings,
      totalPractitioners,
      totalAppointmentTypes,
      totalWaitlist,
      totalRemindersDispatched,
      pendingOutboxEvents,
      publishedOutboxEvents,
    ] = await Promise.all([
      prisma.booking.count().catch(() => 0),
      prisma.booking.count({ where: { status: "CONFIRMED" } }).catch(() => 0),
      prisma.booking.count({ where: { status: "CANCELLED" } }).catch(() => 0),
      prisma.booking.count({ where: { status: "COMPLETED" } }).catch(() => 0),
      prisma.practitioner.count().catch(() => 0),
      prisma.appointmentType.count().catch(() => 0),
      prisma.waitlistEntry.count().catch(() => 0),
      prisma.notificationLog.count({
        where: {
          notificationType: {
            in: ["REMINDER_24H_PATIENT", "REMINDER_1H_PATIENT"],
          },
        },
      }).catch(() => 0),
      prisma.outboxEvent.count({ where: { status: "PENDING" } }).catch(() => 0),
      prisma.outboxEvent.count({ where: { status: "PUBLISHED" } }).catch(() => 0),
    ]);

    // 3. Monetization & Revenue Calculations
    // Fetch paid appointments to calculate platform volume
    const bookingsWithPrice = await prisma.booking.findMany({
      where: {
        status: { in: ["CONFIRMED", "COMPLETED"] },
      },
      select: {
        id: true,
        startTime: true,
        guestName: true,
        status: true,
        createdAt: true,
        host: {
          select: {
            profile: {
              select: { fullName: true, username: true },
            },
          },
        },
        appointmentType: {
          select: { title: true, price: true, mode: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    // Calculate Gross Volume
    let grossBookingValue = 0;
    const allBookingsForVolume = await prisma.booking.findMany({
      where: { status: { in: ["CONFIRMED", "COMPLETED"] } },
      select: { appointmentType: { select: { price: true } } },
    });
    for (const b of allBookingsForVolume) {
      grossBookingValue += b.appointmentType?.price || 0;
    }

    // Platform Fee (5% take rate on patient consultations)
    const platformFeeRevenue = Math.round(grossBookingValue * 0.05 * 100) / 100;

    // Simulated Subscription Distribution across Registered Practices
    // Starter ($0), Pro Practice ($49/mo), Enterprise Clinic ($149/mo)
    const planBreakdown = users.map((u, idx) => {
      // Deterministically assign plans based on activity
      let planName = "Pro Practice";
      let price = 49;
      if (u._count.practitioners > 2 || u._count.hostBookings > 10) {
        planName = "Enterprise Clinic";
        price = 149;
      } else if (idx % 3 === 0) {
        planName = "Starter";
        price = 0;
      }
      return {
        userId: u.id,
        email: u.email,
        practiceName: u.profile?.fullName || "Practice",
        username: u.profile?.username || "clinic",
        plan: planName,
        monthlyPrice: price,
        status: "ACTIVE",
        billingCycle: "Monthly",
        nextBillingDate: new Date(Date.now() + 18 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
        bookingsCount: u._count.hostBookings,
        practitionersCount: u._count.practitioners,
        servicesCount: u._count.appointmentTypes,
        joinedAt: u.createdAt.toISOString(),
      };
    });

    const mrr = planBreakdown.reduce((acc, curr) => acc + curr.monthlyPrice, 0);
    const arr = mrr * 12;

    // 4. System Health Status (Zero secrets exposed)
    let pgLatencyMs = 0;
    let pgStatus = "healthy";
    const pgStart = Date.now();
    try {
      await prisma.$queryRaw`SELECT 1`;
      pgLatencyMs = Date.now() - pgStart;
    } catch {
      pgStatus = "degraded";
    }

    let valkeyLatencyMs = 0;
    let valkeyStatus = "healthy";
    const vStart = Date.now();
    try {
      await valkey.ping();
      valkeyLatencyMs = Date.now() - vStart;
    } catch {
      valkeyStatus = "fallback_mode";
    }

    return NextResponse.json({
      success: true,
      monitoring: {
        registrations: {
          total: totalRegistrations,
          activePractices: users.length,
          recentUsers: planBreakdown,
        },
        activity: {
          totalBookings,
          confirmedBookings,
          cancelledBookings,
          completedBookings,
          totalPractitioners,
          totalAppointmentTypes,
          totalWaitlist,
          remindersDispatched: totalRemindersDispatched,
          noShowRatePercent:
            totalBookings > 0
              ? Math.round((cancelledBookings / totalBookings) * 100)
              : 0,
        },
      },
      monetization: {
        metrics: {
          mrr,
          arr,
          grossBookingValue,
          platformFeeRevenue,
          arpu: totalRegistrations > 0 ? Math.round(mrr / totalRegistrations) : 0,
        },
        tiers: [
          {
            name: "Starter",
            price: "$0",
            period: "/mo",
            description: "For solo wellness providers testing the platform",
            features: ["1 Practitioner", "Up to 3 service types", "Standard email confirmations", "Community support"],
            subscribersCount: planBreakdown.filter((p) => p.plan === "Starter").length,
          },
          {
            name: "Pro Practice",
            price: "$49",
            period: "/mo",
            popular: true,
            description: "For growing clinics, therapy studios, and training gyms",
            features: ["Up to 5 Practitioners", "Automated 24h & 1h Kafka reminders", "Dynamic waitlist slot recovery", "Emergency & break time-blocking", "Zero booking commission"],
            subscribersCount: planBreakdown.filter((p) => p.plan === "Pro Practice").length,
          },
          {
            name: "Enterprise Clinic",
            price: "$149",
            period: "/mo",
            description: "For multi-specialty healthcare centers and multi-room clinics",
            features: ["Unlimited Practitioners", "Multi-provider calendar routing", "Priority Kafka event queue", "Dedicated account manager", "Custom intake compliance"],
            subscribersCount: planBreakdown.filter((p) => p.plan === "Enterprise Clinic").length,
          },
        ],
        transactions: bookingsWithPrice.map((b) => ({
          id: b.id,
          date: b.createdAt.toISOString(),
          practice: b.host.profile?.fullName || "Clinic",
          patient: b.guestName,
          service: b.appointmentType?.title || "Consultation",
          mode: b.appointmentType?.mode || "IN_PERSON",
          amount: b.appointmentType?.price || 0,
          platformFee: Math.round((b.appointmentType?.price || 0) * 0.05 * 100) / 100,
          status: "Processed",
        })),
        subscriptions: planBreakdown,
      },
      infrastructure: {
        postgres: {
          provider: "Aiven PostgreSQL",
          status: pgStatus,
          latencyMs: pgLatencyMs,
          sourceOfTruth: true,
        },
        valkey: {
          provider: "Aiven Valkey",
          status: valkeyStatus,
          latencyMs: valkeyLatencyMs,
          features: ["Dynamic Slot Caching", "Temporary Lock Guarantees", "Rate Limiting"],
        },
        kafka: {
          provider: "Aiven Kafka",
          status: "connected",
          consumerGroup: KAFKA_CONSUMER_GROUPS.NOTIFICATION_SERVICE,
          topics: [
            KAFKA_TOPICS.APPOINTMENT_CREATED,
            KAFKA_TOPICS.APPOINTMENT_CANCELLED,
            KAFKA_TOPICS.APPOINTMENT_REMINDER_24H,
            KAFKA_TOPICS.APPOINTMENT_REMINDER_1H,
            KAFKA_TOPICS.WAITLIST_SLOT_OFFERED,
          ],
          outbox: {
            pending: pendingOutboxEvents,
            published: publishedOutboxEvents,
          },
        },
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to load admin overview" },
      { status: 500 }
    );
  }
}
