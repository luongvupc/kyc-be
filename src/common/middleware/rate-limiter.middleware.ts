// src/common/middleware/rate-limiter.middleware.ts
import {
  Injectable,
  NestMiddleware,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import Redis from 'ioredis';
import { Reflector } from '@nestjs/core';
import { RATE_LIMIT_METADATA } from '../decorators/rate-limit.decorator';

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
  constructor(private readonly reflector: Reflector) {}
  async use(req: Request, res: Response, next: NextFunction) {
    
    const handler = req.route?.stack?.[0]?.handle;

    let config = handler
      ? this.reflector.get(RATE_LIMIT_METADATA, handler)
      : undefined;
    console.log(config);
      config = config || {
        limit: LIMIT,
        windowMs: WINDOW_MS,
      };  
    
    const {limit, windowMs} = config;

    const userId = (req.user as any)?.userId;
    const key = userId ? `user:${userId}` : `ip:${req.ip}`;
    const now = Date.now();
    
    if (useRedis) {
      const route = `${req.method}:${req.originalUrl.split('?')[0]}`;
      const ttlKey = userId ? `user:${userId}:${route}` : `ip:${req.ip}:${route}`;
      const current = await redis!.get(ttlKey);

      if (!current) {
        await redis!.set(ttlKey, '1', 'PX', windowMs);
        res.setHeader('X-RateLimit-Limit', limit);
        res.setHeader('X-RateLimit-Remaining', limit - 1);
        res.setHeader('X-RateLimit-Reset', Math.ceil(windowMs / 1000));
        return next();
      }

      const count = parseInt(current);
      const ttl = await redis!.pttl(ttlKey); // ms remaining

      res.setHeader('X-RateLimit-Limit', limit);
      res.setHeader('X-RateLimit-Remaining', Math.max(0, limit - count));
      res.setHeader('X-RateLimit-Reset', Math.ceil(ttl / 1000));

      if (count >= limit) {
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
      res.setHeader('X-RateLimit-Limit', limit);
      res.setHeader('X-RateLimit-Remaining', limit - 1);
      res.setHeader('X-RateLimit-Reset', Math.ceil(windowMs / 1000));
      return next();
    }

    if (now - record.startTime > windowMs) {
      record.count = 1;
      record.startTime = now;
      res.setHeader('X-RateLimit-Limit', limit);
      res.setHeader('X-RateLimit-Remaining', limit - 1);
      res.setHeader('X-RateLimit-Reset', Math.ceil(windowMs / 1000));
      return next();
    }

    record.count += 1;
    const remaining = limit - record.count;
    const reset = Math.ceil((record.startTime + windowMs - now) / 1000);

    res.setHeader('X-RateLimit-Limit', limit);
    res.setHeader('X-RateLimit-Remaining', Math.max(0, remaining));
    res.setHeader('X-RateLimit-Reset', reset);

    if (record.count > limit) {
      res.setHeader('Retry-After', reset);
      throw new HttpException('Rate limit exceeded (Memory)', HttpStatus.TOO_MANY_REQUESTS);
    }

    return next();
  }
}
