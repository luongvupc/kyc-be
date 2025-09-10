import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { ProfileModule } from '../profile/profile.module';
import { User } from './entities/user.entity';
import { Kyc } from '../kyc/entities/kyc.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { KycModule } from 'src/kyc/kyc.module';
import { CommonModule } from '../common/common.module';

@Module({
  imports: [ProfileModule, TypeOrmModule.forFeature([User, Kyc]), AuthModule, KycModule, CommonModule],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
