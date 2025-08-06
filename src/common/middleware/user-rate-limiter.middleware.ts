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
  
      if (useRedis) {
        // Redis-based logic
        const now = Date.now();
        const ttlKey = `rl:${key}`;
        const current = await redis!.get(ttlKey);
  
        if (!current) {
          await redis!.set(ttlKey, '1', 'PX', WINDOW_MS);
          return next();
        }
  
        const count = parseInt(current);
        if (count >= LIMIT) {
          throw new HttpException('Rate limit exceeded (Redis)', HttpStatus.TOO_MANY_REQUESTS);
        }
  
        await redis!.incr(ttlKey);
        return next();
      }
  
      // Map-based fallback
      const now = Date.now();
      const record = localStore.get(key);
  
      if (!record) {
        localStore.set(key, { count: 1, startTime: now });
        return next();
      }
  
      if (now - record.startTime > WINDOW_MS) {
        record.count = 1;
        record.startTime = now;
      } else {
        record.count += 1;
        if (record.count > LIMIT) {
          throw new HttpException('Rate limit exceeded (Memory)', HttpStatus.TOO_MANY_REQUESTS);
        }
      }
  
      return next();
    }
  }
  