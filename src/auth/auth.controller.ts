// auth.controller.ts
import { Controller, Post, Body, UnauthorizedException, UseGuards, Request, Headers } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { TokenBlacklistGuard } from './token-blacklist.guard';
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

  @Post('logout')
  @UseGuards(JwtAuthGuard, TokenBlacklistGuard)
  async logout(@Request() req: any, @Headers('authorization') authHeader: string): Promise<LogoutResponseDto> {
    return this.authService.logout(req.user.userId, authHeader);
  }

  @Post('logout-all')
  @UseGuards(JwtAuthGuard, TokenBlacklistGuard)
  async logoutAllDevices(@Request() req: any): Promise<LogoutResponseDto> {
    return this.authService.logoutAllDevices(req.user.userId);
  }
}
