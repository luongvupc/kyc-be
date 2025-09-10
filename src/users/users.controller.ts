import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseInterceptors, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthService } from '../auth/auth.service';
import { RolesGuard } from 'src/auth/roles.guard';
import { Roles } from 'src/auth/roles.decorator';
import { KycGuard } from 'src/kyc/kyc.guard';
import { Reflector } from '@nestjs/core';
import { RateLimit } from 'src/common/decorators/rate-limit.decorator';
import { RateLimitGuard } from 'src/common/guards/rate-limit.guard';
import { ForgotPasswordInterceptor, ResetPasswordInterceptor } from 'src/common/interceptors';

@Controller('users')
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    private readonly authService: AuthService,
    private readonly reflector: Reflector,
  ) {}

  @Get('test-rate-limit')
  @UseGuards(JwtAuthGuard,RateLimitGuard)
  @RateLimit(3, 1 * 60 * 1000) // Custom: 10 requests per minute
  async testRateLimit() {
    const rateLimit = this.reflector.get('rateLimit', this.testRateLimit);
    return 'Rate limit test ' + JSON.stringify(rateLimit);
  }

  @Post()
  create(@Body() createUserDto: CreateUserDto) {
    return {
      message: 'User created successfully',
      data: createUserDto,
    };
  }

  @Get()
  findAll() {
    return this.usersService.findAll();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  @Get('secure')
  secureRoute() {
    return 'This route is protected!';
  }

  @UseGuards(JwtAuthGuard, KycGuard)
  @Get('sensitive-data')
  kycRoute() {
    return 'KYC route is protected!';
  }

  @Get('verified-kyc')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async getVerifiedKycUsers() {
    return this.usersService.getVerifiedKycUsers();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    const userId = parseInt(id, 10);
    if (isNaN(userId)) {
      throw new Error('Invalid user ID');
    }
    return this.usersService.findOne(userId);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateUserDto: UpdateUserDto) {
    const userId = parseInt(id, 10);
    if (isNaN(userId)) {
      throw new Error('Invalid user ID');
    }
    return this.usersService.update(userId, updateUserDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    const userId = parseInt(id, 10);
    if (isNaN(userId)) {
      throw new Error('Invalid user ID');
    }
    return this.usersService.remove(userId);
  }

  @Post('register')
  async register(@Body() dto: CreateUserDto) {
    return this.authService.registerUser(dto); // you create this in auth.service.ts
  }

  @Post('forgot-password')
  @UseGuards(RateLimitGuard)
  @RateLimit(100, 15 * 60 * 1000) // 3 requests per 15 minutes
  @UseInterceptors(ForgotPasswordInterceptor)
  async forgotPassword(@Body() body: any) {
    return this.authService.forgotPassword(body.email);
  }

  @Post('reset-password')
  @UseInterceptors(ResetPasswordInterceptor)
  async resetPassword(@Body() body: any) {
    return this.authService.resetPassword(body.token, body.newPassword);
  }

  @Delete('email/:email')
  async removeByEmail(@Param('email') email: string) {
    return this.usersService.removeByEmail(email);
  }
}
