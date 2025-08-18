import { EmailTemplate, EmailTemplateData } from '../email-templates';

export const verificationEmailTemplate: EmailTemplate = {
  subject: 'Verify Your Email Address',
  html: (data: EmailTemplateData): string => `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Verify Your Email</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #007bff; color: white; padding: 20px; text-align: center; border-radius: 5px 5px 0 0; }
        .content { background: #f8f9fa; padding: 20px; border-radius: 0 0 5px 5px; }
        .button { display: inline-block; background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 20px; font-size: 12px; color: #666; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Welcome to Our App!</h1>
        </div>
        <div class="content">
          <h2>Hello ${data.name},</h2>
          <p>Thank you for registering with us. To complete your registration, please verify your email address by clicking the button below:</p>
          
          <a href="${data.baseUrl}/auth/verify-email?token=${data.token}" class="button">Verify Email Address</a>
          
          <p>Or copy and paste this URL into your browser:</p>
          <p style="word-break: break-all; background: #e9ecef; padding: 10px; border-radius: 3px; font-family: monospace;">
            ${data.baseUrl}/auth/verify-email?token=${data.token}
          </p>
          
          <p><strong>Important:</strong> This verification link will expire in 24 hours.</p>
          
          <p>If you didn't create an account with us, please ignore this email.</p>
        </div>
        <div class="footer">
          <p>This is an automated message, please do not reply to this email.</p>
        </div>
      </div>
    </body>
    </html>
  `
};
