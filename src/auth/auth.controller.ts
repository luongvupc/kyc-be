// auth.controller.ts
import { Controller, Post, Body, UnauthorizedException, UseGuards, Request, Headers, Get, Query, BadRequestException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { AuthResponseDto, RefreshResponseDto, LogoutResponseDto } from './dto/auth-response.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  async login(@Body() body: { email: string; password: string }): Promise<AuthResponseDto> {
    const user = await this.authService.validateUser(body.email, body.password);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.authService.login(user);
  }

  @Post('refresh')
  async refreshToken(@Body() refreshTokenDto: RefreshTokenDto): Promise<RefreshResponseDto> {
    return this.authService.refreshToken(refreshTokenDto.refresh_token);
  }

  @Get('verify-email')
  async verifyEmail(@Query('token') token: string): Promise<{ message: string }> {
    if (!token) {
      throw new BadRequestException('Verification token is required');
    }
    return this.authService.verifyEmail(token);
  }

  @Post('resend-verification')
  async resendVerificationEmail(@Body() body: { email: string }): Promise<{ message: string }> {
    if (!body.email) {
      throw new BadRequestException('Email is required');
    }
    return this.authService.resendVerificationEmail(body.email);
  }

  @Get('test-email')
  async testEmailService(): Promise<{ message: string; connected: boolean }> {
    const connected = await this.authService.testEmailConnection();
    return {
      message: connected ? 'Email service is connected' : 'Email service connection failed',
      connected,
    };
  }

  @Get('debug-env')
  async debugEnvironment(): Promise<{ 
    nodeEnv: string; 
    appUrl: string; 
    smtpHost: string;
    smtpPort: string;
  }> {
    return {
      nodeEnv: process.env.NODE_ENV || 'undefined',
      appUrl: process.env.APP_URL || 'undefined',
      smtpHost: process.env.SMTP_HOST || 'undefined',
      smtpPort: process.env.SMTP_PORT || 'undefined',
    };
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  async logout(@Request() req: any, @Headers('authorization') authHeader: string): Promise<LogoutResponseDto> {
    return this.authService.logout(req.user.userId, authHeader);
  }

  @Post('logout-all')
  @UseGuards(JwtAuthGuard)
  async logoutAllDevices(@Request() req: any): Promise<LogoutResponseDto> {
    return this.authService.logoutAllDevices(req.user.userId);
  }
}
