import { Injectable, NestInterceptor, ExecutionContext, CallHandler, BadRequestException } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class ForgotPasswordInterceptor implements NestInterceptor {

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();
    const email = request.body?.email;

    // Validate email presence
    if (!email) {
      throw new BadRequestException('Email is required');
    }

    // Validate email format
    if (!this.isValidEmail(email)) {
      throw new BadRequestException('Invalid email format');
    }

    // Transform email (trim, lowercase)
    const normalizedEmail = email.trim().toLowerCase();
    
    // Update request body with normalized email
    request.body = { email: normalizedEmail };

    // Log the request
    console.log(`Password reset requested for email: ${normalizedEmail}`);

    return next.handle();
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
}
