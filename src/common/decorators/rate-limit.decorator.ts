import { SetMetadata } from "@nestjs/common";

export const RATE_LIMIT_METADATA = 'rateLimit';

export interface RateLimitConfig {
  limit: number;
  windowMs: number;
}

export const RateLimit = (limit: number, windowMs: number) => 
  SetMetadata(RATE_LIMIT_METADATA, { limit, windowMs } as RateLimitConfig);