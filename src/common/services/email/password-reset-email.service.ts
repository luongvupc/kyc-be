import { Injectable } from '@nestjs/common';
import { BaseEmailService } from './base-email.service';
import { EmailTemplateData } from '../../templates/email-templates';
import { passwordResetEmailTemplate } from '../../templates/email/password-reset-email.template';

@Injectable()
export class PasswordResetEmailService extends BaseEmailService {
  /**
   * Send password reset email
   * @param email User's email address
   * @param token Reset token
   * @param name User's name
   */
  async sendPasswordResetEmail(email: string, token: string, name: string): Promise<void> {
    const baseUrl = this.getBaseUrl();
    const templateData: EmailTemplateData = { name, token, baseUrl };
    
    await this.sendEmail(
      email,
      passwordResetEmailTemplate.subject,
      passwordResetEmailTemplate.html(templateData)
    );
  }

  protected logDevelopmentInfo(to: string, subject: string): void {
    console.log('=== PASSWORD RESET EMAIL (MailHog) ===');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log('Check MailHog UI at: http://localhost:8025');
    console.log('=======================================');
  }
}
