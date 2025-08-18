import { Injectable } from '@nestjs/common';
import { VerificationEmailService } from './verification-email.service';
import { PasswordResetEmailService } from './password-reset-email.service';

@Injectable()
export class EmailService {
  constructor(
    private readonly verificationEmailService: VerificationEmailService,
    private readonly passwordResetEmailService: PasswordResetEmailService,
  ) {}

  /**
   * Send email verification email
   * @param email User's email address
   * @param token Verification token
   * @param name User's name
   */
  async sendVerificationEmail(email: string, token: string, name: string): Promise<void> {
    return this.verificationEmailService.sendVerificationEmail(email, token, name);
  }

  /**
   * Send password reset email
   * @param email User's email address
   * @param token Reset token
   * @param name User's name
   */
  async sendPasswordResetEmail(email: string, token: string, name: string): Promise<void> {
    return this.passwordResetEmailService.sendPasswordResetEmail(email, token, name);
  }

  /**
   * Test email service connection
   */
  async testConnection(): Promise<boolean> {
    // Test connection using any of the services (they all share the same transporter)
    return this.verificationEmailService.testConnection();
  }
}
