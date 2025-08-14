import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly configService: ConfigService) {}

  private async getTransporter(): Promise<nodemailer.Transporter> {
    if (this.transporter) {
      return this.transporter;
    }

    const isDevelopment = this.configService.get<string>('NODE_ENV') === 'development';
    
    console.log('EmailService: NODE_ENV =', this.configService.get<string>('NODE_ENV'));
    console.log('EmailService: isDevelopment =', isDevelopment);
    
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

  /**
   * Send email verification email
   * @param email User's email address
   * @param token Verification token
   * @param name User's name
   */
  async sendVerificationEmail(email: string, token: string, name: string): Promise<void> {
    const baseUrl = this.configService.get<string>('APP_URL') || 'http://localhost:3000';
    const verificationUrl = `${baseUrl}/auth/verify-email?token=${token}`;
    
    const emailContent = `
      <h2>Welcome to Our App, ${name}!</h2>
      <p>Thank you for registering. Please click the link below to verify your email address:</p>
      <p><a href="${verificationUrl}">Verify Email Address</a></p>
      <p>Or copy and paste this URL into your browser:</p>
      <p>${verificationUrl}</p>
      <p>This link will expire in 24 hours.</p>
      <p>If you didn't create an account, please ignore this email.</p>
    `;

    const isDevelopment = this.configService.get<string>('NODE_ENV') === 'development';
    
    try {
      // Get transporter (creates it if needed)
      const transporter = await this.getTransporter();
      
      // Send email
      await transporter.sendMail({
        from: '"Your App" <noreply@yourapp.com>',
        to: email,
        subject: 'Verify Your Email Address',
        html: emailContent,
      });

      if (isDevelopment) {
        console.log('=== EMAIL VERIFICATION (MailHog) ===');
        console.log(`To: ${email}`);
        console.log(`Subject: Verify Your Email Address`);
        console.log(`Verification URL: ${verificationUrl}`);
        console.log('Check MailHog UI at: http://localhost:8025');
        console.log('=====================================');
      }
    } catch (error) {
      console.error('Failed to send verification email:', error);
      throw new Error('Failed to send verification email');
    }
  }

  /**
   * Send password reset email
   * @param email User's email address
   * @param token Reset token
   * @param name User's name
   */
  async sendPasswordResetEmail(email: string, token: string, name: string): Promise<void> {
    const baseUrl = this.configService.get<string>('APP_URL') || 'http://localhost:3000';
    const resetUrl = `${baseUrl}/auth/reset-password?token=${token}`;
    
    const emailContent = `
      <h2>Password Reset Request</h2>
      <p>Hello ${name},</p>
      <p>You requested a password reset. Click the link below to reset your password:</p>
      <p><a href="${resetUrl}">Reset Password</a></p>
      <p>Or copy and paste this URL into your browser:</p>
      <p>${resetUrl}</p>
      <p>This link will expire in 1 hour.</p>
      <p>If you didn't request a password reset, please ignore this email.</p>
    `;

    const isDevelopment = this.configService.get<string>('NODE_ENV') === 'development';
    
    try {
      // Get transporter (creates it if needed)
      const transporter = await this.getTransporter();
      
      // Send email
      await transporter.sendMail({
        from: '"Your App" <noreply@yourapp.com>',
        to: email,
        subject: 'Password Reset Request',
        html: emailContent,
      });

      if (isDevelopment) {
        console.log('=== PASSWORD RESET EMAIL (MailHog) ===');
        console.log(`To: ${email}`);
        console.log(`Subject: Password Reset Request`);
        console.log(`Reset URL: ${resetUrl}`);
        console.log('Check MailHog UI at: http://localhost:8025');
        console.log('=======================================');
      }
    } catch (error) {
      console.error('Failed to send password reset email:', error);
      throw new Error('Failed to send password reset email');
    }
  }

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
