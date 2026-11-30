import { Kafka, KafkaConfig, Producer, Consumer, logLevel } from "kafkajs";
import fs from "fs";

declare global {
  // eslint-disable-next-line no-var
  var kafkaSingleton: Kafka | undefined;
  // eslint-disable-next-line no-var
  var kafkaProducerSingleton: Producer | undefined;
}

function getKafkaConfig(): KafkaConfig {
  const brokers = (process.env.KAFKA_BROKERS || "localhost:9092")
    .split(",")
    .map((b) => b.trim());
  const clientId = process.env.KAFKA_CLIENT_ID || "schedula-app";

  let ssl: any = false;

  // 1. Check Aiven TLS Certificate files
  const caPath = process.env.KAFKA_CA_CERT_PATH;
  const certPath = process.env.KAFKA_ACCESS_CERT_PATH;
  const keyPath = process.env.KAFKA_ACCESS_KEY_PATH;

  if (caPath && certPath && keyPath && fs.existsSync(caPath) && fs.existsSync(certPath) && fs.existsSync(keyPath)) {
    ssl = {
      ca: [fs.readFileSync(caPath, "utf-8")],
      cert: fs.readFileSync(certPath, "utf-8"),
      key: fs.readFileSync(keyPath, "utf-8"),
      rejectUnauthorized: process.env.KAFKA_REJECT_UNAUTHORIZED !== "false",
    };
  } else if (process.env.KAFKA_CA_CERT && process.env.KAFKA_ACCESS_CERT && process.env.KAFKA_ACCESS_KEY) {
    // Read raw cert strings from environment variables
    ssl = {
      ca: [process.env.KAFKA_CA_CERT],
      cert: process.env.KAFKA_ACCESS_CERT,
      key: process.env.KAFKA_ACCESS_KEY,
      rejectUnauthorized: process.env.KAFKA_REJECT_UNAUTHORIZED !== "false",
    };
  } else if (process.env.KAFKA_SSL === "true" || process.env.KAFKA_BROKERS?.includes("aivencloud.com")) {
    ssl = {
      rejectUnauthorized: false,
    };
  }

  // 2. Check SASL options (e.g. SCRAM-SHA-256 or PLAIN)
  let sasl: any = undefined;
  if (process.env.KAFKA_SASL_USERNAME && process.env.KAFKA_SASL_PASSWORD) {
    sasl = {
      mechanism: (process.env.KAFKA_SASL_MECHANISM || "scram-sha-256") as any,
      username: process.env.KAFKA_SASL_USERNAME,
      password: process.env.KAFKA_SASL_PASSWORD,
    };
  }

  return {
    clientId,
    brokers,
    ssl,
    sasl,
    logLevel: logLevel.ERROR,
    connectionTimeout: 5000,
    retry: {
      initialRetryTime: 300,
      retries: 5,
    },
  };
}

export function createKafkaClient(): Kafka {
  return new Kafka(getKafkaConfig());
}

export const kafka = globalThis.kafkaSingleton ?? createKafkaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.kafkaSingleton = kafka;
}

export async function getKafkaProducer(): Promise<Producer> {
  if (globalThis.kafkaProducerSingleton) {
    return globalThis.kafkaProducerSingleton;
  }

  const producer = kafka.producer({
    allowAutoTopicCreation: true,
  });

  try {
    await producer.connect();
    console.log("[Aiven Kafka] Producer connected successfully.");
    globalThis.kafkaProducerSingleton = producer;
  } catch (err: any) {
    console.warn("[Aiven Kafka] Producer connection notice:", err.message);
  }

  return producer;
}

export function createKafkaConsumer(groupId: string): Consumer {
  return kafka.consumer({
    groupId,
    allowAutoTopicCreation: true,
    sessionTimeout: 30000,
    heartbeatInterval: 3000,
  });
}
