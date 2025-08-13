import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import Redis from 'ioredis';
import { Request } from 'express';

interface RateRecord {
  count: number;
  startTime: number;
}

interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  reset: number;
  retryAfter?: number;
}

@Injectable()
export class RateLimiterService {
  private readonly localStore = new Map<string, RateRecord>();
  private readonly useRedis = process.env.USE_REDIS === 'true';
  private readonly redis = this.useRedis ? new Redis(process.env.REDIS_URL) : null;
  private readonly defaultLimit = 10;
  private readonly defaultWindowMs = 60 * 1000;

  async checkRateLimit(
    req: Request,
    limit: number = this.defaultLimit,
    windowMs: number = this.defaultWindowMs,
  ): Promise<RateLimitResult> {
    const now = Date.now();

    if (this.useRedis) {
      return this.checkRedisRateLimit(req, limit, windowMs);
    } else {
      return this.checkMemoryRateLimit(req, limit, windowMs, now);
    }
  }

  private async checkRedisRateLimit(
    req: Request,
    limit: number,
    windowMs: number,
  ): Promise<RateLimitResult> {
    const ttlKey = this.generateKey(req);
    const current = await this.redis!.get(ttlKey);

    if (!current) {
      await this.redis!.set(ttlKey, '1', 'PX', windowMs);
      return {
        allowed: true,
        limit,
        remaining: limit - 1,
        reset: Math.ceil(windowMs / 1000),
      };
    }

    const count = parseInt(current);
    const ttl = await this.redis!.pttl(ttlKey);

    if (count >= limit) {
      return {
        allowed: false,
        limit,
        remaining: 0,
        reset: Math.ceil(ttl / 1000),
        retryAfter: Math.ceil(ttl / 1000),
      };
    }

    await this.redis!.incr(ttlKey);
    return {
      allowed: true,
      limit,
      remaining: Math.max(0, limit - count - 1),
      reset: Math.ceil(ttl / 1000),
    };
  }

  private checkMemoryRateLimit(
    req: Request,
    limit: number,
    windowMs: number,
    now: number,
  ): RateLimitResult {
    const key = this.generateKey(req);
    const record = this.localStore.get(key);
  
    if (!record) {
      this.localStore.set(key, { count: 1, startTime: now });
      return {
        allowed: true,
        limit,
        remaining: limit - 1,
        reset: Math.ceil(windowMs / 1000),
      };
    }

    if (now - record.startTime > windowMs) {
      record.count = 1;
      record.startTime = now;
      return {
        allowed: true,
        limit,
        remaining: limit - 1,
        reset: Math.ceil(windowMs / 1000),
      };
    }

    record.count += 1;
    const remaining = limit - record.count;
    const reset = Math.ceil((record.startTime + windowMs - now) / 1000);

    if (record.count > limit) {
      return {
        allowed: false,
        limit,
        remaining: 0,
        reset,
        retryAfter: reset,
      };
    }

    return {
      allowed: true,
      limit,
      remaining: Math.max(0, remaining),
      reset,
    };
  }

  generateKey(req: Request): string {
    const userId = (req.user as any)?.userId;
    const route = `${req.method}:${req.originalUrl.split('?')[0]}`;
    return userId ? `rate-limit:user:${userId}:${route}` : `rate-limit:ip:${req.ip}:${route}`;
  }
}
