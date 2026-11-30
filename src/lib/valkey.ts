import Redis, { RedisOptions } from "ioredis";

declare global {
  // eslint-disable-next-line no-var
  var valkeyClientSingleton: Redis | undefined;
}

function getValkeyConfiguration(): { url?: string; options: RedisOptions } {
  const url = process.env.VALKEY_URL || process.env.REDIS_URL;
  const isTls =
    url?.startsWith("rediss://") ||
    process.env.VALKEY_TLS === "true" ||
    process.env.REDIS_TLS === "true";

  const options: RedisOptions = {
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
    connectTimeout: 5000,
    retryStrategy(times) {
      // Exponential backoff with ceiling
      const delay = Math.min(times * 100, 2000);
      return delay;
    },
    lazyConnect: true,
  };

  if (isTls) {
    options.tls = {
      rejectUnauthorized: process.env.VALKEY_REJECT_UNAUTHORIZED === "true",
    };
  }

  return { url, options };
}

function createValkeyClient(): Redis {
  const { url, options } = getValkeyConfiguration();

  let client: Redis;
  if (url) {
    client = new Redis(url, options);
  } else {
    client = new Redis({
      host: process.env.VALKEY_HOST || "127.0.0.1",
      port: Number(process.env.VALKEY_PORT) || 6379,
      password: process.env.VALKEY_PASSWORD || undefined,
      ...options,
    });
  }

  client.on("connect", () => {
    console.log("[Aiven Valkey] Successfully connected to Valkey server.");
  });

  client.on("error", (err) => {
    // Log as warning rather than crashing process
    console.warn("[Aiven Valkey] Connection warning:", err.message);
  });

  return client;
}

export const valkey =
  globalThis.valkeyClientSingleton ?? createValkeyClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.valkeyClientSingleton = valkey;
}

export default valkey;
