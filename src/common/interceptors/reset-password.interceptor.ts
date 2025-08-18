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
      const strength = this.calculatePasswordStrength(newPassword);
      const suggestions = this.getPasswordSuggestions(strength);
      throw new BadRequestException(`Password is too weak (strength: ${strength}/5). ${suggestions}`);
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
    // Check against common weak passwords
    const weakPasswords = [
      'password', '123456', '12345678', 'qwerty', 'abc123',
      'password123', 'admin', 'letmein', 'welcome', 'monkey',
      'dragon', 'master', 'hello', 'freedom', 'whatever',
      'qazwsx', 'trustno1', 'letmein', 'starwars', 'matrix'
    ];
    
    if (weakPasswords.includes(password.toLowerCase())) {
      return true;
    }

    // Check password strength using multiple criteria
    const strength = this.calculatePasswordStrength(password);
    return strength < 3; // Require at least 3/5 strength
  }

  private calculatePasswordStrength(password: string): number {
    let score = 0;
    
    // Length check
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    
    // Character variety checks
    if (/[a-z]/.test(password)) score++; // lowercase letters
    if (/[A-Z]/.test(password)) score++; // uppercase letters
    if (/[0-9]/.test(password)) score++; // numbers
    if (/[^A-Za-z0-9]/.test(password)) score++; // special characters
    
    // Bonus points for complexity
    if (password.length >= 16) score++; // extra long passwords
    if (this.hasNoRepeatingPatterns(password)) score++;
    if (this.hasNoSequentialChars(password)) score++;
    
    return Math.min(score, 5); // Cap at 5
  }

  private hasNoRepeatingPatterns(password: string): boolean {
    // Check for repeating character patterns (e.g., "aaa", "123123")
    for (let i = 0; i < password.length - 2; i++) {
      const pattern = password.substring(i, i + 3);
      if (password.includes(pattern, i + 1)) {
        return false;
      }
    }
    return true;
  }

  private hasNoSequentialChars(password: string): boolean {
    // Check for sequential characters (e.g., "abc", "123", "qwe")
    const sequences = [
      'abcdefghijklmnopqrstuvwxyz',
      'zyxwvutsrqponmlkjihgfedcba',
      '0123456789',
      '9876543210',
      'qwertyuiop',
      'poiuytrewq',
      'asdfghjkl',
      'lkjhgfdsa',
      'zxcvbnm',
      'mnbvcxz'
    ];
    
    for (const seq of sequences) {
      for (let i = 0; i <= seq.length - 3; i++) {
        const sequence = seq.substring(i, i + 3);
        if (password.toLowerCase().includes(sequence)) {
          return false;
        }
      }
    }
    return true;
  }

  private getPasswordSuggestions(strength: number): string {
    const suggestions = [];
    
    if (strength < 2) {
      suggestions.push('Use at least 8 characters');
    }
    if (strength < 3) {
      suggestions.push('Include uppercase and lowercase letters');
    }
    if (strength < 4) {
      suggestions.push('Add numbers and special characters');
    }
    if (strength < 5) {
      suggestions.push('Avoid common patterns and sequences');
    }
    
    return suggestions.length > 0 ? `Suggestions: ${suggestions.join(', ')}` : 'Password meets basic requirements.';
  }
}
