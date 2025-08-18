import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RateLimiterService } from './services/rate-limiter.service';
import { VerificationEmailService, PasswordResetEmailService, EmailService } from './services/email';

@Module({
  imports: [ConfigModule],
  providers: [
    RateLimiterService,
    VerificationEmailService,
    PasswordResetEmailService,
    EmailService,
  ],
  exports: [RateLimiterService, EmailService],
})
export class CommonModule {}
