# Email Service Architecture

This directory contains a hierarchical email service system designed for maintainability and extensibility.

## Architecture Overview

```
BaseEmailService (abstract)
├── VerificationEmailService
├── PasswordResetEmailService
└── EmailService (facade)
```

## Components

### BaseEmailService (Abstract)
- **Purpose**: Base class containing common email functionality
- **Responsibilities**:
  - SMTP transporter management (MailHog for development, production SMTP for production)
  - Configuration management
  - Common email sending logic
  - Connection testing
- **Abstract Methods**:
  - `logDevelopmentInfo()` - Each service implements its own logging

### VerificationEmailService
- **Purpose**: Handles email verification emails
- **Extends**: BaseEmailService
- **Template**: Uses `verificationEmailTemplate`

### PasswordResetEmailService
- **Purpose**: Handles password reset emails
- **Extends**: BaseEmailService
- **Template**: Uses `passwordResetEmailTemplate`

### EmailService (Facade)
- **Purpose**: Main service that orchestrates all email operations
- **Responsibilities**:
  - Provides a clean API for other modules
  - Delegates to specific email services
  - Maintains backward compatibility

## Templates

Templates are separated into individual files for better maintainability:
- `verification-email.template.ts` - Email verification template
- `password-reset-email.template.ts` - Password reset template

## Usage

```typescript
// In your module
constructor(private readonly emailService: EmailService) {}

// Send verification email
await this.emailService.sendVerificationEmail(email, token, name);

// Send password reset email
await this.emailService.sendPasswordResetEmail(email, token, name);
```

## Adding New Email Types

1. Create a new template file in `src/common/templates/`
2. Create a new service extending `BaseEmailService`
3. Add the service to `CommonModule`
4. Add the method to `EmailService` facade
5. Export the new service from `CommonModule`

## Benefits

- **Single Responsibility**: Each service handles one type of email
- **DRY Principle**: Common functionality in base class
- **Easy Testing**: Each service can be tested independently
- **Maintainable**: Templates and logic are separated
- **Extensible**: Easy to add new email types
- **Type Safe**: Full TypeScript support
