import Redis from "ioredis";
import { LRUCache } from "lru-cache";
import { log } from "../utils/logger.util";
import { ENV } from "../config/env";

export interface ICache {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
  del(key: string): Promise<void>;
  flush(pattern?: string): Promise<void>;
  isRedis: boolean;
}

class MemoryCache implements ICache {
  readonly isRedis = false;
  private store = new LRUCache<string, { value: unknown; exp: number }>({
    max: 1000,
    ttl: 60 * 60 * 1000, 
  });

  async get<T>(key: string): Promise<T | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.exp) { this.store.delete(key); return null; }
    return entry.value as T;
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    this.store.set(key, { value, exp: Date.now() + ttlSeconds * 1000 });
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }

  async flush(pattern?: string): Promise<void> {
    if (!pattern) { this.store.clear(); return; }
    const prefix = pattern.replace(/\*$/, "");
    for await (const key of this.store.keys()) {
      if (key.startsWith(prefix)) this.store.delete(key);
    }
  }
}

function normalizeRedisUrl(raw: string): string | null {
  const url = raw.trim().replace(/^["']|["']$/g, "");

  try {
    new URL(url);
    return url;
  } catch {
    log("[cache] Invalid REDIS_URL");
    return null;
  }
}

class RedisCache implements ICache {
  readonly isRedis = true;
  private client: Redis;

  constructor(url: string) {
    this.client = new Redis(url, {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
      lazyConnect: true,
      connectTimeout: 5000,
      retryStrategy: (times) => {
        if (times > 3) {
          log("[cache] Redis connection failed after 3 retries, falling back to memory cache");
          return null;
        }
        return Math.min(times * 500, 3000);
      },
    });

    this.client.on("connect", () =>
      log("[cache] Redis connected")
    );

    this.client.on("ready", () =>
      log("[cache] Redis ready")
    );

    this.client.on("error", (err) =>
      log(`[cache] Redis error: ${err.message}`)
    );

    this.client.on("close", () =>
      log("[cache] Redis connection closed")
    );
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const raw = await this.client.get(key);
      if (!raw) return null;
      return JSON.parse(raw) as T;
    } catch (err) {
      log(`[cache] Redis get failed: ${err instanceof Error ? err.message : String(err)}`);
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    try {
      await this.client.set(key, JSON.stringify(value), "EX", ttlSeconds);
    } catch (err) {
      log(`[cache] Redis set failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.client.del(key);
    } catch (err) {
      log(`[cache] Redis del failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async flush(pattern?: string): Promise<void> {
    try {
      if (!pattern) { await this.client.flushdb(); return; }
      const keys = await this.client.keys(pattern);
      if (keys.length) await this.client.del(...keys);
    } catch (err) {
      log(`[cache] Redis flush failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}


function createCache(): ICache {
  const redisUrl = normalizeRedisUrl(ENV.REDIS_URL);
  if (redisUrl) {
    try {
      log("[cache] Using Redis cache");
      return new RedisCache(redisUrl);
    } catch (err) {
      log("[cache] Redis initialization failed, falling back to memory cache");
      return new MemoryCache();
    }
  }
  log("[cache] REDIS_URL not set — using in-memory LRU cache");
  return new MemoryCache();
}

export const cache = createCache();

export const TTL = {
  SHORT:  60,                    // 1 minute  — user-specific volatile data
  MEDIUM: 5 * 60,                // 5 minutes — reports, bids
  MATERIALS: 10 * 60,            // 10 minutes — material catalogue snapshots
  LONG:   30 * 60,               // 30 minutes — transparency / analytics
  DAY:    24 * 60 * 60,          // 24 hours
  THREE_DAYS: (24 * 60 * 60) * 3 // 72 hours — user session
} as const;
