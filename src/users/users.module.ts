import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { ProfileModule } from '../profile/profile.module';
import { User } from './entities/user.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { KycModule } from 'src/kyc/kyc.module';

@Module({
  imports: [ProfileModule, TypeOrmModule.forFeature([User]), AuthModule, KycModule],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
