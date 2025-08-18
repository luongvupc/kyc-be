import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RateLimiterService } from './services/rate-limiter.service';
import { VerificationEmailService, PasswordResetEmailService, EmailService } from './services/email';
import { ForgotPasswordInterceptor } from './interceptors/forgot-password.interceptor';
import { ResetPasswordInterceptor } from './interceptors/reset-password.interceptor';

@Module({
  imports: [ConfigModule],
  providers: [
    RateLimiterService,
    VerificationEmailService,
    PasswordResetEmailService,
    EmailService,
    ForgotPasswordInterceptor,
    ResetPasswordInterceptor,
  ],
  exports: [RateLimiterService, EmailService, ForgotPasswordInterceptor, ResetPasswordInterceptor],
})
export class CommonModule {}
