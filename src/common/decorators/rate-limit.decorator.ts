import { SetMetadata } from "@nestjs/common";
export const RATE_LIMIT_METADATA = 'rateLimit';
import * as fs from 'fs';

export interface RateLimitConfig {
  limit: number;
  windowMs: number;
}

export function RateLimit(limit: number, windowMs: number): MethodDecorator {
  return (target: any, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
    fs.appendFileSync('time.log', 'RateLimit called\n');
    SetMetadata(RATE_LIMIT_METADATA, { limit, windowMs } as RateLimitConfig)(
      target,
      propertyKey as string,
      descriptor as any,
    );
  };
}
