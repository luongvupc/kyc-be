// src/common/middleware/rate-limiter.middleware.ts
import {
  Injectable,
  NestMiddleware,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { RateLimiterService } from '../services/rate-limiter.service';
import * as fs from 'fs';
import { Reflector } from '@nestjs/core';

@Injectable()
export class RateLimiterMiddleware implements NestMiddleware {
  async use(req: Request, res: Response, next: NextFunction) {
    const rateLimiterService = new RateLimiterService();
    const userId = (req.user as any)?.userId;
    const route = `${req.method}:${req.originalUrl.split('?')[0]}`;
    const key = userId ? `user:${userId}:${route}` : `ip:${req.ip}:${route}`;
    const result = await rateLimiterService.checkRateLimit(key);
    if (!result.allowed) {
      res.setHeader('Retry-After', result.retryAfter);
      throw new HttpException('Rate limit exceeded', HttpStatus.TOO_MANY_REQUESTS);
    }

    res.setHeader('X-RateLimit-Limit', result.limit);
    res.setHeader('X-RateLimit-Remaining', result.remaining);
    res.setHeader('X-RateLimit-Reset', result.reset);
    return next();
  }
}
