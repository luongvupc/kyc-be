// src/common/middleware/rate-limiter.middleware.ts
import {
  Injectable,
  NestMiddleware,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import Redis from 'ioredis';

interface RateRecord {
  count: number;
  startTime: number;
}

const LIMIT = 10;
const WINDOW_MS = 60 * 1000;

const localStore = new Map<string, RateRecord>();
const useRedis = process.env.USE_REDIS === 'true';
const redis = useRedis ? new Redis(process.env.REDIS_URL) : null;

@Injectable()
export class RateLimiterMiddleware implements NestMiddleware {
  async use(req: Request, res: Response, next: NextFunction) {
    const userId = (req.user as any)?.userId;
    const key = userId ? `user:${userId}` : `ip:${req.ip}`;
    const now = Date.now();

    if (useRedis) {
      const ttlKey = `rl:${key}`;
      const current = await redis!.get(ttlKey);

      if (!current) {
        await redis!.set(ttlKey, '1', 'PX', WINDOW_MS);
        res.setHeader('X-RateLimit-Limit', LIMIT);
        res.setHeader('X-RateLimit-Remaining', LIMIT - 1);
        res.setHeader('X-RateLimit-Reset', Math.ceil(WINDOW_MS / 1000));
        return next();
      }

      const count = parseInt(current);
      const ttl = await redis!.pttl(ttlKey); // ms remaining

      res.setHeader('X-RateLimit-Limit', LIMIT);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, LIMIT - count));
      res.setHeader('X-RateLimit-Reset', Math.ceil(ttl / 1000));

      if (count >= LIMIT) {
        res.setHeader('Retry-After', Math.ceil(ttl / 1000));
        throw new HttpException('Rate limit exceeded (Redis)', HttpStatus.TOO_MANY_REQUESTS);
      }

      await redis!.incr(ttlKey);
      return next();
    }

    // Map fallback
    const record = localStore.get(key);

    if (!record) {
      localStore.set(key, { count: 1, startTime: now });
      res.setHeader('X-RateLimit-Limit', LIMIT);
      res.setHeader('X-RateLimit-Remaining', LIMIT - 1);
      res.setHeader('X-RateLimit-Reset', Math.ceil(WINDOW_MS / 1000));
      return next();
    }

    if (now - record.startTime > WINDOW_MS) {
      record.count = 1;
      record.startTime = now;
      res.setHeader('X-RateLimit-Limit', LIMIT);
      res.setHeader('X-RateLimit-Remaining', LIMIT - 1);
      res.setHeader('X-RateLimit-Reset', Math.ceil(WINDOW_MS / 1000));
      return next();
    }

    record.count += 1;
    const remaining = LIMIT - record.count;
    const reset = Math.ceil((record.startTime + WINDOW_MS - now) / 1000);

    res.setHeader('X-RateLimit-Limit', LIMIT);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, remaining));
    res.setHeader('X-RateLimit-Reset', reset);

    if (record.count > LIMIT) {
      res.setHeader('Retry-After', reset);
      throw new HttpException('Rate limit exceeded (Memory)', HttpStatus.TOO_MANY_REQUESTS);
    }

    return next();
  }
}
