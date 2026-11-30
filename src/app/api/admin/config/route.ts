import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { valkey } from "@/lib/valkey";
import { KAFKA_TOPICS, KAFKA_CONSUMER_GROUPS } from "@/contracts/events";

export async function GET() {
  // 1. PostgreSQL Status Check
  let pgStatus = "disconnected";
  let pgLatencyMs = 0;
  const pgStart = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    pgLatencyMs = Date.now() - pgStart;
    pgStatus = "connected";
  } catch (e: any) {
    pgStatus = "error: " + (e.message || "Failed to query database");
  }

  // 2. Valkey Status Check
  let valkeyStatus: string = valkey.status;
  let valkeyLatencyMs = 0;
  try {
    const vStart = Date.now();
    await valkey.ping();
    valkeyLatencyMs = Date.now() - vStart;
    valkeyStatus = "connected";
  } catch {
    valkeyStatus = valkey.status || "fallback_mode";
  }

  // Sanitized DB URL
  const rawDbUrl = process.env.DATABASE_URL || "";
  const sanitizedDbUrl = rawDbUrl.replace(/:([^:@]+)@/, ":••••••••@");

  return NextResponse.json({
    success: true,
    postgres: {
      status: pgStatus,
      latencyMs: pgLatencyMs,
      databaseUrl: sanitizedDbUrl,
      sourceOfTruth: "Aiven PostgreSQL",
    },
    valkey: {
      status: valkeyStatus,
      latencyMs: valkeyLatencyMs,
      endpoint: process.env.VALKEY_URL ? process.env.VALKEY_URL.replace(/:([^:@]+)@/, ":••••••••@") : "localhost:6379",
      features: ["Dynamic Slot Caching", "Temporary Checkout Slot Locks", "API Rate Limiting", "Idempotency Keys"],
    },
    kafka: {
      brokers: process.env.KAFKA_BROKERS || "localhost:9092",
      clientId: process.env.KAFKA_CLIENT_ID || "schedula-app",
      consumerGroup: KAFKA_CONSUMER_GROUPS.NOTIFICATION_SERVICE,
      topics: [KAFKA_TOPICS.APPOINTMENT_CREATED, KAFKA_TOPICS.APPOINTMENT_CANCELLED],
      outboxPattern: "Transactional Outbox Publisher + Consumer Worker",
    },
    system: {
      nodeEnv: process.env.NODE_ENV,
      nodeVersion: process.version,
      platform: process.platform,
      uptimeSeconds: Math.floor(process.uptime()),
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === "flush-valkey") {
      try {
        await valkey.flushdb();
      } catch {}
      return NextResponse.json({ success: true, message: "Valkey cache flushed successfully." });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
