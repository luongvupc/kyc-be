import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { Kyc } from '../kyc/entities/kyc.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Kyc)
    private readonly kycRepo: Repository<Kyc>,
  ) {}

  async create(dto: CreateUserDto) {
    const hash = await bcrypt.hash(dto.password, 10);
    const user = this.userRepo.create({
      ...dto,
      password: hash,
    });
    return this.userRepo.save(user);
  }

  findAll() {
    return this.userRepo.find();
  }

  findOne(id: number) {
    return this.userRepo.findOneBy({ id });
  }

  update(id: number, dto: Partial<CreateUserDto>) {
    return this.userRepo.update(id, dto);
  }

  remove(id: number) {
    return this.userRepo.delete(id);
  }

  async removeByEmail(email: string) {
    // First, find the user
    const user = await this.userRepo.findOne({ where: { email } });
    
    if (!user) {
      return {
        message: 'User not found',
        affected: 0
      };
    }

    // Delete associated KYC record if it exists
    await this.kycRepo.delete({ user: { id: user.id } });

    // Then delete the user
    const result = await this.userRepo.delete({ email });
    
    return {
      message: 'User and associated KYC records deleted successfully',
      affected: result.affected
    };
  }

  async getVerifiedKycUsers() {
    const users = await this.userRepo
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.kyc', 'kyc')
      .where('kyc.status = :status', { status: 'approved' })
      .select([
        'user.id',
        'user.name',
        'user.email',
        'user.role',
        'user.isEmailVerified',
        'user.firstName',
        'user.lastName',
        'user.displayName',
        'kyc.id',
        'kyc.fullName',
        'kyc.idNumber',
        'kyc.status',
        'kyc.applicantId'
      ])
      .getMany();

    return {
      message: 'Verified KYC users retrieved successfully',
      count: users.length,
      data: users
    };
  }
}
