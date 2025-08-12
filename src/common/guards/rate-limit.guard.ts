import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { RateLimiterService } from "../services/rate-limiter.service";
import { HttpException, HttpStatus } from "@nestjs/common";
import { RATE_LIMIT_METADATA } from "../decorators/rate-limit.decorator";
import * as fs from 'fs';

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly rateLimiterService: RateLimiterService,
  ) {
    fs.appendFileSync('time.log', 'RateLimitGuard constructed called\n');
  }

  async canActivate(context: ExecutionContext) {
    
    fs.appendFileSync('time.log', 'RateLimitGuard canActivate called\n');
    
    const request = context.switchToHttp().getRequest();
    const meta = this.reflector.get(RATE_LIMIT_METADATA, context.getHandler()) 
        ?? this.reflector.get(RATE_LIMIT_METADATA, context.getClass())
        ?? { limit: 10, windowMs: 60 * 1000 };

    const { limit, windowMs } = meta;

    const userId = (request.user as any)?.userId;
    const route = `${request.method}:${request.originalUrl.split('?')[0]}`;
    const key = this.rateLimiterService.generateKey(userId, request.ip, route);
    
    const result = await this.rateLimiterService.checkRateLimit(key, limit, windowMs);
    
    if (!result.allowed) {
        request.res.setHeader('Retry-After', result.retryAfter);
        throw new HttpException('Rate limit exceeded', HttpStatus.TOO_MANY_REQUESTS);
    }
    
    request.res.setHeader('X-RateLimit-Limit', result.limit);
    request.res.setHeader('X-RateLimit-Remaining', result.remaining);
    request.res.setHeader('X-RateLimit-Reset', result.reset);
    
    return true;
  }
}