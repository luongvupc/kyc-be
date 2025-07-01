// auth.service.ts
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  // Dummy method — replace with real DB logic
  async validateUser(email: string, pass: string): Promise<any> {
    if (email === 'vu@example.com' && pass === '123456') {
      return { id: 1, name: 'Vu', email };
    }
    return null;
  }

  async login(user: any) {
    const payload = { email: user.email, sub: user.id };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}
