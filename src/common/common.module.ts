import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RateLimiterService } from './services/rate-limiter.service';
import { EmailService } from './services/email.service';
import { VerificationEmailService } from './services/verification-email.service';
import { PasswordResetEmailService } from './services/password-reset-email.service';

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
