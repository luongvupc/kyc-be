import { Module } from '@nestjs/common';
import { RateLimiterService } from './services/rate-limiter.service';
import { EmailService } from './services/email.service';

@Module({
  providers: [RateLimiterService, EmailService],
  exports: [RateLimiterService, EmailService],
})
export class CommonModule {}
