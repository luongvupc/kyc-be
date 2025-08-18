import { Injectable, NestInterceptor, ExecutionContext, CallHandler, BadRequestException } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class ResetPasswordInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { token, newPassword } = request.body;

    // Validate token presence
    if (!token) {
      throw new BadRequestException('Reset token is required');
    }

    // Validate password presence and strength
    if (!newPassword) {
      throw new BadRequestException('New password is required');
    }

    if (typeof newPassword !== 'string') {
      throw new BadRequestException('Password must be a string');
    }

    if (newPassword.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters long');
    }

    // Check for common weak passwords
    if (this.isWeakPassword(newPassword)) {
      throw new BadRequestException('Password is too weak. Please choose a stronger password.');
    }

    // Transform password (trim)
    const normalizedPassword = newPassword.trim();
    
    // Update request body with normalized values
    request.body = { 
      token: token.trim(), 
      newPassword: normalizedPassword 
    };

    // Log the request (without sensitive data)
    console.log(`Password reset attempted with token: ${token.substring(0, 8)}...`);

    return next.handle();
  }

  private isWeakPassword(password: string): boolean {
    const weakPasswords = [
      'password', '123456', '12345678', 'qwerty', 'abc123',
      'password123', 'admin', 'letmein', 'welcome', 'monkey'
    ];
    
    return weakPasswords.includes(password.toLowerCase());
  }
}
