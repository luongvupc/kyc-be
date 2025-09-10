import * as bcrypt from 'bcryptjs';
import { User } from '../users/entities/user.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { JwtService } from '@nestjs/jwt';
import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { CreateUserDto } from '../users/dto/create-user.dto';
import { AuthResponseDto, RefreshResponseDto, LogoutResponseDto } from './dto/auth-response.dto';
import Redis from 'ioredis';
import * as crypto from 'crypto';
import { EmailService } from '../common/services/email';

@Injectable()
export class AuthService {
  private readonly redis: Redis;
  private readonly useRedis: boolean;

  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    private jwtService: JwtService,
    private emailService: EmailService,
  ) {
    this.useRedis = process.env.USE_REDIS === 'true';
    this.redis = this.useRedis ? new Redis(process.env.REDIS_URL) : null;
  }

  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.userRepo.findOne({ where: { email } });
    
    if (!user) {
      return null;
    }

    // For OAuth users, skip password verification
    if (user.oauthProvider && !user.password) {
      if (!user.isEmailVerified) {
        throw new UnauthorizedException('Please verify your email address before logging in.');
      }
      const { password, ...result } = user;
      return result;
    }

    // For regular users, verify password
    if (user.password && await bcrypt.compare(password, user.password)) {
      if (!user.isEmailVerified) {
        throw new UnauthorizedException('Please verify your email address before logging in. Check your inbox for a verification email.');
      }
      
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

    // Generate email verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date();
    verificationExpires.setHours(verificationExpires.getHours() + 24); // 24 hours from now

    // Create new user
    const newUser = this.userRepo.create({
      ...createUserDto,
      password: hashedPassword,
      isEmailVerified: false,
      emailVerificationToken: verificationToken,
      emailVerificationExpires: verificationExpires,
    });

    // Save user to database
    const savedUser = await this.userRepo.save(newUser);

    // Send verification email
    try {
      await this.emailService.sendVerificationEmail(
        savedUser.email,
        verificationToken,
        savedUser.name
      );
    } catch (error) {
      console.error('Failed to send verification email:', error);
      // Don't fail registration if email fails, but log it
    }

    // Remove sensitive data from response
    const { password, emailVerificationToken, emailVerificationExpires, ...result } = savedUser;
    
    return {
      message: 'User registered successfully. Please check your email to verify your account.',
      data: result,
    };
  }

  /**
   * Verify user email with token
   * @param token Verification token
   * @returns Success message
   */
  async verifyEmail(token: string): Promise<{ message: string }> {
    const user = await this.userRepo.findOne({ 
      where: { emailVerificationToken: token } 
    });

    if (!user) {
      throw new BadRequestException('Invalid verification token');
    }

    if (user.isEmailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    if (user.emailVerificationExpires < new Date()) {
      throw new BadRequestException('Verification token has expired');
    }

    // Mark email as verified and clear verification data
    await this.userRepo.update(user.id, {
      isEmailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpires: null,
    });

    return {
      message: 'Email verified successfully! You can now log in to your account.',
    };
  }

  /**
   * Resend verification email
   * @param email User's email address
   * @returns Success message
   */
  async resendVerificationEmail(email: string): Promise<{ message: string }> {
    const user = await this.userRepo.findOne({ where: { email } });

    if (!user) {
      throw new BadRequestException('User not found');
    }

    if (user.isEmailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    // Generate new verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const verificationExpires = new Date();
    verificationExpires.setHours(verificationExpires.getHours() + 24);

    // Update user with new verification data
    await this.userRepo.update(user.id, {
      emailVerificationToken: verificationToken,
      emailVerificationExpires: verificationExpires,
    });

    // Send new verification email
    try {
      await this.emailService.sendVerificationEmail(
        user.email,
        verificationToken,
        user.name
      );
    } catch (error) {
      console.error('Failed to send verification email:', error);
      throw new BadRequestException('Failed to send verification email');
    }

    return {
      message: 'Verification email sent successfully. Please check your inbox.',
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

  /**
   * Forgot password - send password reset email
   * @param email User's email address
   * @returns Success message
   */
  async forgotPassword(email: string): Promise<{ message: string }> {
    const user = await this.userRepo.findOne({ where: { email } });

    if (!user) {
      // Don't reveal if user exists or not for security
      return {
        message: 'If an account with that email exists, a password reset email has been sent.',
      };
    }

    if (!user.isEmailVerified) {
      throw new BadRequestException('Please verify your email address before requesting a password reset.');
    }

    // Generate password reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetExpires = new Date();
    resetExpires.setHours(resetExpires.getHours() + 1); // 1 hour from now

    // Update user with reset token
    await this.userRepo.update(user.id, {
      passwordResetToken: resetToken,
      passwordResetExpires: resetExpires,
    });

    // Send password reset email
    try {
      await this.emailService.sendPasswordResetEmail(
        user.email,
        resetToken,
        user.name
      );
    } catch (error) {
      console.error('Failed to send password reset email:', error);
      throw new BadRequestException('Failed to send password reset email');
    }

    return {
      message: 'If an account with that email exists, a password reset email has been sent.',
    };
  }

  /**
   * Reset password with token
   * @param token Reset token
   * @param newPassword New password
   * @returns Success message
   */
  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    const user = await this.userRepo.findOne({ 
      where: { passwordResetToken: token } 
    });

    if (!user) {
      throw new BadRequestException('Invalid reset token');
    }

    if (user.passwordResetExpires < new Date()) {
      throw new BadRequestException('Reset token has expired');
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password and clear reset data
    await this.userRepo.update(user.id, {
      password: hashedPassword,
      passwordResetToken: null,
      passwordResetExpires: null,
      refreshTokenHash: null, // Invalidate all refresh tokens
    });

    return {
      message: 'Password reset successfully! You can now log in with your new password.',
    };
  }

  /**
   * Handle OAuth user authentication
   * @param profile OAuth profile from strategy
   * @param provider OAuth provider name
   * @returns User object
   */
  async handleOAuthUser(profile: any, provider: string): Promise<any> {
    const { email, firstName, lastName, displayName, id: oauthId } = profile;
    
    // Check if user already exists
    let user = await this.userRepo.findOne({ 
      where: { email } 
    });

    if (user) {
      // Update existing user with OAuth info if not already set
      if (!user.oauthProvider) {
        await this.userRepo.update(user.id, {
          oauthProvider: provider,
          oauthId: oauthId.toString(),
          firstName: firstName || user.firstName,
          lastName: lastName || user.lastName,
          displayName: displayName || user.displayName,
          isEmailVerified: true, // OAuth emails are pre-verified
        });
        
        // Refresh user data
        user = await this.userRepo.findOne({ where: { id: user.id } });
      }
    } else {
      // Create new OAuth user
      const newUser = this.userRepo.create({
        email,
        firstName,
        lastName,
        displayName,
        name: `${firstName || ''} ${lastName || ''}`.trim() || displayName,
        oauthProvider: provider,
        oauthId: oauthId.toString(),
        isEmailVerified: true, // OAuth emails are pre-verified
        role: 'user',
      });

      user = await this.userRepo.save(newUser);
    }

    // Remove sensitive data
    const { password, emailVerificationToken, emailVerificationExpires, ...result } = user;
    return result;
  }

  /**
   * Get user by ID
   * @param userId User ID
   * @returns User object
   */
  async getUserById(userId: number): Promise<any> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    
    // Remove sensitive data
    const { password, emailVerificationToken, emailVerificationExpires, ...result } = user;
    return result;
  }

  /**
   * Unlink OAuth account from user
   * @param userId User ID
   * @returns Updated user object
   */
  async unlinkOAuthAccount(userId: number): Promise<any> {
    const user = await this.userRepo.findOne({ where: { id: userId } });
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    if (!user.oauthProvider) {
      throw new BadRequestException('User does not have a linked OAuth account');
    }

    // Check if user has a password set
    if (!user.password) {
      throw new BadRequestException('Cannot unlink OAuth account. Please set a password first.');
    }

    // Remove OAuth information
    await this.userRepo.update(userId, {
      oauthProvider: null,
      oauthId: null,
      firstName: null,
      lastName: null,
      displayName: null,
    });

    // Return updated user
    const updatedUser = await this.userRepo.findOne({ where: { id: userId } });
    const { password, emailVerificationToken, emailVerificationExpires, ...result } = updatedUser;
    return result;
  }

  /**
   * Test email service connection
   */
  async testEmailConnection(): Promise<boolean> {
    try {
      return await this.emailService.testConnection();
    } catch (error) {
      console.error('Email connection test failed:', error);
      return false;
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
