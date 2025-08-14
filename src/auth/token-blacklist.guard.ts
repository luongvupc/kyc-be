import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

@Injectable()
export class TokenBlacklistGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers.authorization;

    // If no authorization header, skip blacklist check (let other guards handle auth)
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return true; // Allow the request to continue
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Only check blacklist if we have a valid token format
    if (token && token.length > 0) {
      try {
        // Check if token is blacklisted
        const isBlacklisted = await this.authService.isTokenBlacklisted(token);
        if (isBlacklisted) {
          throw new UnauthorizedException('Token has been revoked');
        }
      } catch (error) {
        if (error instanceof UnauthorizedException) {
          throw error;
        }
        // If there's an error checking blacklist, log it but don't block the request
        // This prevents blacklist failures from breaking the entire system
        console.warn('Blacklist check failed:', error);
      }
    }

    return true; // Allow the request to continue
  }
}
