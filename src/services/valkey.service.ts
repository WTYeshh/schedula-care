import { valkey } from "@/lib/valkey";

// Local in-memory fallback store if Valkey server is unreachable
const memoryFallback = new Map<string, { value: string; expiresAt: number }>();

function getFallback(key: string): string | null {
  const item = memoryFallback.get(key);
  if (!item) return null;
  if (Date.now() > item.expiresAt) {
    memoryFallback.delete(key);
    return null;
  }
  return item.value;
}

function setFallback(key: string, value: string, ttlSeconds: number) {
  memoryFallback.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

function delFallback(key: string) {
  memoryFallback.delete(key);
}

export class ValkeyService {
  private static isConnected(): boolean {
    return valkey.status === "ready" || valkey.status === "connect";
  }

  // --------------------------------------------------------------------------
  // 1. Temporary Slot Locking (prevents multiple guests from starting booking at same time)
  // --------------------------------------------------------------------------
  static async acquireSlotLock(
    hostId: string,
    startTime: string | Date,
    guestIdentifier: string,
    ttlSeconds = 300 // 5 minutes default
  ): Promise<{ acquired: boolean; lockKey: string; lockValue: string }> {
    const epoch = new Date(startTime).getTime();
    const lockKey = `schedula:lock:slot:${hostId}:${epoch}`;
    const lockValue = `${guestIdentifier}:${Date.now()}:${Math.random().toString(36).slice(2)}`;

    try {
      if (this.isConnected()) {
        // NX = only set if not exists, EX = expire in seconds
        const result = await valkey.set(lockKey, lockValue, "EX", ttlSeconds, "NX");
        if (result === "OK") {
          return { acquired: true, lockKey, lockValue };
        }
        return { acquired: false, lockKey, lockValue: "" };
      }
    } catch (error) {
      console.warn("[ValkeyService] acquireSlotLock error, falling back:", error);
    }

    // In-memory fallback
    const existing = getFallback(lockKey);
    if (existing) {
      return { acquired: false, lockKey, lockValue: "" };
    }
    setFallback(lockKey, lockValue, ttlSeconds);
    return { acquired: true, lockKey, lockValue };
  }

  static async releaseSlotLock(
    lockKey: string,
    lockValue: string
  ): Promise<boolean> {
    try {
      if (this.isConnected()) {
        // Lua script to safely release lock only if value matches (prevents releasing someone else's expired lock)
        const luaScript = `
          if redis.call("get", KEYS[1]) == ARGV[1] then
            return redis.call("del", KEYS[1])
          else
            return 0
          end
        `;
        const res = await valkey.eval(luaScript, 1, lockKey, lockValue);
        return res === 1;
      }
    } catch (error) {
      console.warn("[ValkeyService] releaseSlotLock error:", error);
    }

    const current = getFallback(lockKey);
    if (current === lockValue) {
      delFallback(lockKey);
      return true;
    }
    return false;
  }

  // --------------------------------------------------------------------------
  // 2. Availability Caching
  // --------------------------------------------------------------------------
  static async getCachedAvailability(
    hostId: string,
    dateStr: string,
    duration: number
  ): Promise<any | null> {
    const key = `schedula:avail:${hostId}:${dateStr}:${duration}`;
    try {
      if (this.isConnected()) {
        const raw = await valkey.get(key);
        if (raw) return JSON.parse(raw);
      }
    } catch (error) {
      console.warn("[ValkeyService] getCachedAvailability error:", error);
    }

    const fallback = getFallback(key);
    return fallback ? JSON.parse(fallback) : null;
  }

  static async setCachedAvailability(
    hostId: string,
    dateStr: string,
    duration: number,
    slots: any[],
    ttlSeconds = 600 // 10 minutes
  ): Promise<void> {
    const key = `schedula:avail:${hostId}:${dateStr}:${duration}`;
    const val = JSON.stringify(slots);
    try {
      if (this.isConnected()) {
        await valkey.set(key, val, "EX", ttlSeconds);
        return;
      }
    } catch (error) {
      console.warn("[ValkeyService] setCachedAvailability error:", error);
    }
    setFallback(key, val, ttlSeconds);
  }

  static async invalidateHostAvailability(hostId: string): Promise<void> {
    try {
      if (this.isConnected()) {
        const pattern = `schedula:avail:${hostId}:*`;
        const keys = await valkey.keys(pattern);
        if (keys.length > 0) {
          await valkey.del(...keys);
        }
      }
    } catch (error) {
      console.warn("[ValkeyService] invalidateHostAvailability error:", error);
    }

    for (const key of Array.from(memoryFallback.keys())) {
      if (key.startsWith(`schedula:avail:${hostId}:`)) {
        memoryFallback.delete(key);
      }
    }
  }

  // --------------------------------------------------------------------------
  // 3. User Profile Caching
  // --------------------------------------------------------------------------
  static async getCachedProfile(username: string): Promise<any | null> {
    const key = `schedula:profile:${username.toLowerCase()}`;
    try {
      if (this.isConnected()) {
        const raw = await valkey.get(key);
        if (raw) return JSON.parse(raw);
      }
    } catch (error) {
      console.warn("[ValkeyService] getCachedProfile error:", error);
    }

    const fallback = getFallback(key);
    return fallback ? JSON.parse(fallback) : null;
  }

  static async setCachedProfile(
    username: string,
    profileData: any,
    ttlSeconds = 3600 // 1 hour
  ): Promise<void> {
    const key = `schedula:profile:${username.toLowerCase()}`;
    const val = JSON.stringify(profileData);
    try {
      if (this.isConnected()) {
        await valkey.set(key, val, "EX", ttlSeconds);
        return;
      }
    } catch (error) {
      console.warn("[ValkeyService] setCachedProfile error:", error);
    }
    setFallback(key, val, ttlSeconds);
  }

  static async invalidateProfile(username: string): Promise<void> {
    const key = `schedula:profile:${username.toLowerCase()}`;
    try {
      if (this.isConnected()) {
        await valkey.del(key);
      }
    } catch (error) {
      console.warn("[ValkeyService] invalidateProfile error:", error);
    }
    delFallback(key);
  }

  // --------------------------------------------------------------------------
  // 4. API Rate Limiting
  // --------------------------------------------------------------------------
  static async checkRateLimit(
    identifier: string,
    limit = 60,
    windowSeconds = 60
  ): Promise<{ allowed: boolean; count: number; ttl: number }> {
    const key = `schedula:ratelimit:${identifier}`;
    try {
      if (this.isConnected()) {
        const count = await valkey.incr(key);
        if (count === 1) {
          await valkey.expire(key, windowSeconds);
        }
        const ttl = await valkey.ttl(key);
        return {
          allowed: count <= limit,
          count,
          ttl: ttl > 0 ? ttl : windowSeconds,
        };
      }
    } catch (error) {
      console.warn("[ValkeyService] checkRateLimit error:", error);
    }

    // In-memory fallback
    const raw = getFallback(key);
    const count = (raw ? parseInt(raw, 10) : 0) + 1;
    setFallback(key, count.toString(), windowSeconds);
    return {
      allowed: count <= limit,
      count,
      ttl: windowSeconds,
    };
  }

  // --------------------------------------------------------------------------
  // 5. Idempotency Keys (for POST /api/bookings and financial/booking actions)
  // --------------------------------------------------------------------------
  static async checkAndSetIdempotency(
    key: string,
    ttlSeconds = 3600
  ): Promise<boolean> {
    const redisKey = `schedula:idemp:${key}`;
    try {
      if (this.isConnected()) {
        const res = await valkey.set(redisKey, "PROCESSING", "EX", ttlSeconds, "NX");
        return res === "OK";
      }
    } catch (error) {
      console.warn("[ValkeyService] checkAndSetIdempotency error:", error);
    }

    if (getFallback(redisKey)) {
      return false;
    }
    setFallback(redisKey, "PROCESSING", ttlSeconds);
    return true;
  }

  static async saveIdempotencyResult(
    key: string,
    result: any,
    ttlSeconds = 3600
  ): Promise<void> {
    const redisKey = `schedula:idemp:${key}`;
    const val = JSON.stringify(result);
    try {
      if (this.isConnected()) {
        await valkey.set(redisKey, val, "EX", ttlSeconds);
        return;
      }
    } catch (error) {
      console.warn("[ValkeyService] saveIdempotencyResult error:", error);
    }
    setFallback(redisKey, val, ttlSeconds);
  }

  static async getIdempotencyResult(key: string): Promise<any | null> {
    const redisKey = `schedula:idemp:${key}`;
    try {
      if (this.isConnected()) {
        const raw = await valkey.get(redisKey);
        if (raw && raw !== "PROCESSING") return JSON.parse(raw);
      }
    } catch (error) {
      console.warn("[ValkeyService] getIdempotencyResult error:", error);
    }
    const val = getFallback(redisKey);
    return val && val !== "PROCESSING" ? JSON.parse(val) : null;
  }
}
