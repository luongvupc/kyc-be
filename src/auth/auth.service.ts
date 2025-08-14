import * as bcrypt from 'bcryptjs';
import { User } from '../users/entities/user.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { AuthResponseDto, RefreshResponseDto, LogoutResponseDto } from './dto/auth-response.dto';
import Redis from 'ioredis';

@Injectable()
export class AuthService {
  private readonly redis: Redis;
  private readonly useRedis: boolean;

  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    private jwtService: JwtService,
  ) {
    this.useRedis = process.env.USE_REDIS === 'true';
    this.redis = this.useRedis ? new Redis(process.env.REDIS_URL) : null;
  }

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.userRepo.findOne({ where: { email } });
    if (user && await bcrypt.compare(password, user.password)) {
      const { password, ...result } = user;
      return result;
    }
    return null;
  }

  async login(user: any): Promise<AuthResponseDto> {
    const payload = { sub: user.id, email: user.email, role: user.role };
    
    // Generate access token (short-lived) - uses module configuration
    const accessToken = this.jwtService.sign(payload);
    
    // Generate refresh token (long-lived)
    const refreshToken = this.jwtService.sign(
      { sub: user.id, type: 'refresh' },
      { expiresIn: '7d' }
    );
    
    // Store refresh token hash in user record (for token invalidation)
    const refreshTokenHash = await bcrypt.hash(refreshToken, 10);
    await this.userRepo.update(user.id, { refreshTokenHash });
    
    return {
      access_token: accessToken,
      refresh_token: refreshToken,
      expires_in: 15 * 60, // 15 minutes in seconds
      refresh_expires_in: 7 * 24 * 60 * 60, // 7 days in seconds
      token_type: 'Bearer',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    };
  }

  async registerUser(createUserDto: CreateUserDto) {
    // Check if user already exists
    const existingUser = await this.userRepo.findOne({ 
      where: { email: createUserDto.email } 
    });
    
    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);

    // Create new user
    const newUser = this.userRepo.create({
      ...createUserDto,
      password: hashedPassword,
    });

    // Save user to database
    const savedUser = await this.userRepo.save(newUser);

    // Remove password from response
    const { password, ...result } = savedUser;
    
    return {
      message: 'User registered successfully',
      data: result,
    };
  }

  async refreshToken(refreshToken: string): Promise<RefreshResponseDto> {
    try {
      // Verify the refresh token
      const payload = this.jwtService.verify(refreshToken);
      
      if (payload.type !== 'refresh') {
        throw new UnauthorizedException('Invalid token type');
      }

      // Get user from database
      const user = await this.userRepo.findOne({ where: { id: payload.sub } });
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      // Verify refresh token hash
      const isValidToken = await bcrypt.compare(refreshToken, user.refreshTokenHash);
      if (!isValidToken) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Generate new access token - uses module configuration
      const newPayload = { sub: user.id, email: user.email, role: user.role };
      const newAccessToken = this.jwtService.sign(newPayload);

      return {
        access_token: newAccessToken,
        expires_in: 15 * 60, // 15 minutes in seconds
        token_type: 'Bearer',
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      };
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        throw new UnauthorizedException('Refresh token expired');
      }
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(userId: number, accessToken: string): Promise<LogoutResponseDto> {
    // Extract token from "Bearer <token>" format
    const token = accessToken.replace('Bearer ', '');
    
    // Add current access token to blacklist
    if (this.useRedis && this.redis) {
      try {
        // Decode JWT to get expiration time
        const payload = this.decodeJwtPayload(token);
        if (payload && payload.exp) {
          const now = Math.floor(Date.now() / 1000);
          const timeToExpiry = payload.exp - now;
          
          if (timeToExpiry > 0) {
            // Add token to blacklist with TTL matching token expiration
            await this.redis.setex(`blacklist:${token}`, timeToExpiry, '1');
            console.log(`Access token blacklisted, expires in ${timeToExpiry} seconds`);
          }
        }
      } catch (error) {
        console.warn('Could not blacklist token:', error);
      }
    }
    
    // Clear the refresh token hash to invalidate refresh tokens
    await this.userRepo.update(userId, { refreshTokenHash: null });
    
    return {
      message: 'Logged out successfully',
    };
  }

  async logoutAllDevices(userId: number): Promise<LogoutResponseDto> {
    // Get user to check if they have any active sessions
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    
    // Clear the refresh token hash to invalidate all refresh tokens
    await this.userRepo.update(userId, { refreshTokenHash: null });
    
    // Note: For logoutAllDevices, we can't blacklist specific access tokens
    // since we don't have access to them. The refresh token invalidation
    // will prevent new access tokens from being generated.
    // Access tokens will naturally expire after 15 minutes.
    
    return {
      message: 'Logged out from all devices successfully',
    };
  }

  /**
   * Check if a token is blacklisted
   * @param token The JWT token to check
   * @returns true if token is blacklisted, false otherwise
   */
  async isTokenBlacklisted(token: string): Promise<boolean> {
    if (!this.useRedis || !this.redis) {
      return false;
    }

    try {
      const blacklistKey = `blacklist:${token}`;
      const exists = await this.redis.exists(blacklistKey);
      return exists === 1;
    } catch (error) {
      console.error('Error checking token blacklist:', error);
      return false;
    }
  }

  /**
   * Decode JWT payload without verification (for getting expiration time)
   * @param token The JWT token to decode
   * @returns Decoded payload or null if invalid
   */
  private decodeJwtPayload(token: string): any {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch (error) {
      return null;
    }
  }
}
