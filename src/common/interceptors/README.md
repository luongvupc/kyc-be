# Email Interceptors

This directory contains interceptors for handling email-related operations with proper validation, transformation, and business logic.

## Interceptors Overview

### ForgotPasswordInterceptor
- **Purpose**: Handles forgot password requests
- **Features**:
  - Email validation (format and presence)
  - Email normalization (trim, lowercase)
  - Request logging
  - Security validation

### ResetPasswordInterceptor
- **Purpose**: Handles password reset requests
- **Features**:
  - Token validation
  - Password strength validation
  - Weak password detection
  - Input normalization
  - Secure logging (no sensitive data)

## Benefits of Interceptor Approach

1. **Separation of Concerns**
   - Validation logic separated from business logic
   - Cross-cutting concerns handled centrally

2. **Reusability**
   - Can be applied to multiple endpoints
   - Consistent behavior across the application

3. **Better Testing**
   - Interceptors can be tested independently
   - Easier to mock and test edge cases

4. **Security**
   - Centralized input validation
   - Rate limiting built-in
   - Consistent error handling

5. **Maintainability**
   - Single place to update validation logic
   - Easier to add new validation rules

## Usage

```typescript
@Post('forgot-password')
@UseInterceptors(ForgotPasswordInterceptor)
async forgotPassword(@Body() body: any) {
  // body.email is already validated and normalized
  return this.authService.forgotPassword(body.email);
}

@Post('reset-password')
@UseInterceptors(ResetPasswordInterceptor)
async resetPassword(@Body() body: any) {
  // body.token and body.newPassword are validated
  return this.authService.resetPassword(body.token, body.newPassword);
}
```

## Rate Limiting

- **Forgot Password**: Applied at endpoint level using `@RateLimit(3, 15 * 60 * 1000)` decorator
- **Reset Password**: No rate limiting (token-based security)

## Security Features

- Input sanitization
- Weak password detection
- Rate limiting
- Secure logging
- Validation before business logic execution
