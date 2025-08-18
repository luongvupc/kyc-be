import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export abstract class BaseEmailService {
  protected transporter: nodemailer.Transporter | null = null;

  constructor(protected readonly configService: ConfigService) {}

  protected async getTransporter(): Promise<nodemailer.Transporter> {
    if (this.transporter) {
      return this.transporter;
    }

    const isDevelopment = this.configService.get<string>('NODE_ENV') === 'development';
    
    if (isDevelopment) {
      console.log('EmailService: Creating MailHog transporter on port 1025');
      // Use MailHog in development - direct SMTP connection
      this.transporter = nodemailer.createTransport('smtp://localhost:1025');
    } else {
      console.log('EmailService: Creating production SMTP transporter');
      // Use production email service
      this.transporter = nodemailer.createTransport({
        host: this.configService.get<string>('SMTP_HOST'),
        port: parseInt(this.configService.get<string>('SMTP_PORT') || '587'),
        secure: this.configService.get<string>('SMTP_SECURE') === 'true',
        auth: {
          user: this.configService.get<string>('SMTP_USER'),
          pass: this.configService.get<string>('SMTP_PASS'),
        },
      });
    }

    return this.transporter;
  }

  protected getBaseUrl(): string {
    return this.configService.get<string>('APP_URL') || 'http://localhost:3000';
  }

  protected isDevelopment(): boolean {
    return this.configService.get<string>('NODE_ENV') === 'development';
  }

  protected async sendEmail(
    to: string,
    subject: string,
    html: string,
    from: string = '"Your App" <noreply@yourapp.com>'
  ): Promise<void> {
    try {
      const transporter = await this.getTransporter();
      
      await transporter.sendMail({
        from,
        to,
        subject,
        html,
      });

      if (this.isDevelopment()) {
        this.logDevelopmentInfo(to, subject);
      }
    } catch (error) {
      console.error('Failed to send email:', error);
      throw new Error('Failed to send email');
    }
  }

  protected abstract logDevelopmentInfo(to: string, subject: string): void;

  /**
   * Test email service connection
   */
  async testConnection(): Promise<boolean> {
    try {
      const transporter = await this.getTransporter();
      await transporter.verify();
      return true;
    } catch (error) {
      console.error('Email service connection failed:', error);
      return false;
    }
  }
}
