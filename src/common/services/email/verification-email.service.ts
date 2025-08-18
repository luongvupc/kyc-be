import { Injectable } from '@nestjs/common';
import { BaseEmailService } from './base-email.service';
import { EmailTemplateData } from '../../templates/email-templates';
import { verificationEmailTemplate } from '../../templates/email/verification-email.template';

@Injectable()
export class VerificationEmailService extends BaseEmailService {
  /**
   * Send email verification email
   * @param email User's email address
   * @param token Verification token
   * @param name User's name
   */
  async sendVerificationEmail(email: string, token: string, name: string): Promise<void> {
    const baseUrl = this.getBaseUrl();
    const templateData: EmailTemplateData = { name, token, baseUrl };
    
    await this.sendEmail(
      email,
      verificationEmailTemplate.subject,
      verificationEmailTemplate.html(templateData)
    );
  }

  protected logDevelopmentInfo(to: string, subject: string): void {
    console.log('=== EMAIL VERIFICATION (MailHog) ===');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log('Check MailHog UI at: http://localhost:8025');
    console.log('=====================================');
  }
}
