import "dotenv/config";
import { prisma } from "../lib/prisma";
import { getKafkaProducer } from "../lib/kafka";
import { OutboxStatus } from "@prisma/client";

const POLL_INTERVAL_MS = 2000;
const BATCH_SIZE = 20;
const MAX_RETRIES = 5;

let isRunning = true;

async function processOutboxBatch() {
  const pendingEvents = await prisma.outboxEvent.findMany({
    where: {
      OR: [
        { status: OutboxStatus.PENDING },
        {
          status: OutboxStatus.FAILED,
          retryCount: { lt: MAX_RETRIES },
        },
      ],
    },
    orderBy: { createdAt: "asc" },
    take: BATCH_SIZE,
  });

  if (pendingEvents.length === 0) {
    return;
  }

  console.log(`[Outbox Publisher] Processing batch of ${pendingEvents.length} events...`);
  const producer = await getKafkaProducer();

  for (const event of pendingEvents) {
    try {
      await producer.send({
        topic: event.eventType,
        messages: [
          {
            key: event.aggregateId,
            value: JSON.stringify(event.payload),
            headers: {
              eventId: event.id,
              aggregateType: event.aggregateType,
              aggregateId: event.aggregateId,
              eventType: event.eventType,
              timestamp: event.createdAt.toISOString(),
            },
          },
        ],
      });

      // Mark as published
      await prisma.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: OutboxStatus.PUBLISHED,
          publishedAt: new Date(),
          lastError: null,
        },
      });

      console.log(
        `[Outbox Publisher] Successfully published event ${event.id} (${event.eventType}) for aggregate ${event.aggregateId}`
      );
    } catch (err: any) {
      console.error(
        `[Outbox Publisher] Failed to publish event ${event.id}:`,
        err.message
      );

      const nextRetry = event.retryCount + 1;
      await prisma.outboxEvent.update({
        where: { id: event.id },
        data: {
          status: nextRetry >= MAX_RETRIES ? OutboxStatus.FAILED : OutboxStatus.PENDING,
          retryCount: nextRetry,
          lastError: err.message || "Unknown Kafka publish error",
        },
      });
    }
  }
}

async function startOutboxPublisher() {
  console.log("[Outbox Publisher] Starting Outbox Publisher worker...");
  console.log(`[Outbox Publisher] Poll interval: ${POLL_INTERVAL_MS}ms, Batch size: ${BATCH_SIZE}`);

  while (isRunning) {
    try {
      await processOutboxBatch();
    } catch (err: any) {
      console.error("[Outbox Publisher] Error during batch processing loop:", err.message);
    }

    // Sleep before next poll
    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  console.log("[Outbox Publisher] Publisher loop stopped.");
}

// Graceful shutdown
process.on("SIGINT", () => {
  console.log("\n[Outbox Publisher] Received SIGINT. Shutting down gracefully...");
  isRunning = false;
});

process.on("SIGTERM", () => {
  console.log("\n[Outbox Publisher] Received SIGTERM. Shutting down gracefully...");
  isRunning = false;
});

startOutboxPublisher().catch((err) => {
  console.error("[Outbox Publisher] Fatal error in worker:", err);
  process.exit(1);
});
