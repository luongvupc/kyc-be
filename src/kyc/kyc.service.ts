import { Injectable } from '@nestjs/common';
import { Kyc } from './entities/kyc.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException } from '@nestjs/common';

@Injectable()
export class KycService {

    constructor(
        @InjectRepository(Kyc)
        private readonly kycRepo: Repository<Kyc>,
        ) {}

        async submitKyc(
        userId: number,
        body: { fullName: string; idNumber: string },
        files: { front?: string; back?: string },
        ) {
        // If user has submitted before, update
        const existing = await this.kycRepo.findOne({ where: { user: { id: userId } } });
        
        if (existing) {
            existing.fullName = body.fullName;
            existing.idNumber = body.idNumber;
            existing.frontIdImage = files.front ?? existing.frontIdImage;
            existing.backIdImage = files.back ?? existing.backIdImage;
            existing.status = 'pending';
            return this.kycRepo.save(existing);
        }
        
        // Otherwise, create new
        const kyc = this.kycRepo.create({
            user: { id: userId },
            fullName: body.fullName,
            idNumber: body.idNumber,
            frontIdImage: files.front,
            backIdImage: files.back,
            status: 'pending',
        });
        
        return this.kycRepo.save(kyc);
    }  
      
    async findByUserId(userId: number) {
        return this.kycRepo.findOne({
            where: {
            user: { id: userId },
            },
            relations: ['user'],
        });
    }

    async updateStatus(id: number, status: 'approved' | 'rejected') {
        const kyc = await this.kycRepo.findOneBy({ id });
        if (!kyc) {
            throw new NotFoundException('KYC record not found');
        }
        kyc.status = status;
        return this.kycRepo.save(kyc);
      } 
}
