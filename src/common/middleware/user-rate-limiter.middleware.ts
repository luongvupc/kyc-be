import {
    Injectable,
    NestMiddleware,
    HttpException,
    HttpStatus,
  } from '@nestjs/common';
  import { Request, Response, NextFunction } from 'express';
  
  interface RateRecord {
    count: number;
    startTime: number;
  }
  
  const LIMIT = 10;
  const WINDOW_MS = 60 * 1000;
  
  const store = new Map<string, RateRecord>();
  
  @Injectable()
  export class RateLimiterMiddleware implements NestMiddleware {
    use(req: Request, res: Response, next: NextFunction) {
      const userId = (req.user as any)?.userId;
      const key = userId ? `user:${userId}` : `ip:${req.ip}`;
      const now = Date.now();
  
      const record = store.get(key); // temporary in-memory storage
  
      if (!record) {
        store.set(key, { count: 1, startTime: now });
        return next();
      }
  
      if (now - record.startTime > WINDOW_MS) {
        record.count = 1;
        record.startTime = now;
      } else {
        record.count += 1;
        if (record.count > LIMIT) {
          throw new HttpException('Too many requests. Please slow down.', HttpStatus.TOO_MANY_REQUESTS);
        }
      }
  
      return next();
    }
  }
  