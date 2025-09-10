// auth.controller.ts
import { Controller, Post, Body, UnauthorizedException, UseGuards, Request, Headers, Get, Query, BadRequestException, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { AuthResponseDto, RefreshResponseDto, LogoutResponseDto } from './dto/auth-response.dto';
import { FacebookAuthGuard } from './guards/facebook-auth.guard';
import { GoogleAuthGuard } from './guards/google-auth.guard';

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

  // Facebook OAuth routes
  @Get('facebook')
  @UseGuards(FacebookAuthGuard)
  async facebookAuth() {
    // This route initiates Facebook OAuth
    // The guard will redirect to Facebook
  }

  @Get('facebook/callback')
  @UseGuards(FacebookAuthGuard)
  async facebookAuthCallback(@Req() req: any) {
    const user = await this.authService.handleOAuthUser(req.user, 'facebook');
    const authResult = await this.authService.login(user);
    
    // Return JSON response for frontend consumption
    return {
      success: true,
      message: 'Facebook authentication successful',
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          firstName: user.firstName,
          lastName: user.lastName,
          displayName: user.displayName,
          role: user.role,
          oauthProvider: user.oauthProvider,
        },
        auth: authResult,
      },
    };
  }

  // Google OAuth routes
  @Get('google')
  @UseGuards(GoogleAuthGuard)
  async googleAuth() {
    // This route initiates Google OAuth
    // The guard will redirect to Google
  }

  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  async googleAuthCallback(@Req() req: any) {
    const user = await this.authService.handleOAuthUser(req.user, 'google');
    const authResult = await this.authService.login(user);
    
    // Return JSON response for frontend consumption
    return {
      success: true,
      message: 'Google authentication successful',
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          firstName: user.firstName,
          lastName: user.lastName,
          displayName: user.displayName,
          role: user.role,
          oauthProvider: user.oauthProvider,
        },
        auth: authResult,
      },
    };
  }

  // OAuth URL endpoints for frontend
  @Get('oauth/urls')
  getOAuthUrls() {
    const baseUrl = process.env.APP_URL || 'http://localhost:3000';
    
    return {
      success: true,
      data: {
        facebook: `${baseUrl}/auth/facebook`,
        google: `${baseUrl}/auth/google`,
        facebookCallback: `${baseUrl}/auth/facebook/callback`,
        googleCallback: `${baseUrl}/auth/google/callback`,
      },
    };
  }

  // OAuth status check
  @Get('oauth/status')
  @UseGuards(JwtAuthGuard)
  async getOAuthStatus(@Request() req: any) {
    const user = await this.authService.getUserById(req.user.userId);
    
    return {
      success: true,
      data: {
        hasOAuth: !!user.oauthProvider,
        oauthProvider: user.oauthProvider,
        oauthId: user.oauthId,
        isLinked: !!user.oauthProvider && !!user.password, // Has both OAuth and password
      },
    };
  }

  // Unlink OAuth account
  @Post('oauth/unlink')
  @UseGuards(JwtAuthGuard)
  async unlinkOAuth(@Request() req: any) {
    const result = await this.authService.unlinkOAuthAccount(req.user.userId);
    
    return {
      success: true,
      message: 'OAuth account unlinked successfully',
      data: result,
    };
  }
}
