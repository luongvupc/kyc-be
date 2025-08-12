import { SetMetadata } from "@nestjs/common";
export const RATE_LIMIT_METADATA = 'rateLimit';

export interface RateLimitConfig {
  limit: number;
  windowMs: number;
}

export function RateLimit(limit: number, windowMs: number): MethodDecorator {
  return (target: any, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
    SetMetadata(RATE_LIMIT_METADATA, { limit, windowMs } as RateLimitConfig)(
      target,
      propertyKey as string,
      descriptor as any,
    );

    const original = descriptor.value;

    descriptor.value = async function (...args: any[]) {
      try {
        const result = await original.apply(this, args);
        return result;
      } catch (error) {
        throw error;
      }
    };
  };
}
