import { Injectable } from '@nestjs/common';
import { Kyc } from './entities/kyc.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException } from '@nestjs/common';
import * as dotenv from 'dotenv';
import * as crypto from 'crypto';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import * as bodyParser from 'body-parser';
dotenv.config();

@Injectable()
export class KycService {

    constructor(
        @InjectRepository(Kyc)
        private readonly kycRepo: Repository<Kyc>,
        private readonly httpService: HttpService,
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

    async getSumsubToken(userId: number) {
        // Check if Sumsub environment variables are configured
        const appToken = process.env.SUMSUB_APP_TOKEN;
        const secretKey = process.env.SUMSUB_SECRET_KEY;

        if (!appToken || !secretKey) {
            throw new Error('Sumsub configuration missing. Please set SUMSUB_APP_TOKEN and SUMSUB_SECRET_KEY environment variables.');
        }

        // Initialize KYC record if not exists
        let kyc = await this.kycRepo.findOne({ where: { user: { id: userId } }, relations: ['user'] });
        if (!kyc) {
            kyc = this.kycRepo.create({ user: { id: userId }, status: 'pending' });
            await this.kycRepo.save(kyc);
        }

        const ts = Math.floor(Date.now() / 1000).toString();
        // Use userId as externalUserId for Sumsub
        const payload = {
            userId: String(userId),
            ttlInSecs: 600,
            levelName: 'id-and-liveness',
        };

        const bodyString = JSON.stringify(payload);

        // (must follow: <ts><method><path><body>)
        const method = 'POST';
        const path = '/resources/accessTokens/sdk';
        const stringToSign = ts + method + path + bodyString;
        const signature = crypto.createHmac('sha256', secretKey).update(stringToSign).digest('hex');

        try {
            const response = await firstValueFrom(
                this.httpService.request({
                    url: 'https://api.sumsub.com/resources/accessTokens/sdk',
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json; charset=utf-8',
                        'Content-Length': Buffer.byteLength(bodyString),
                        'X-App-Token': appToken,
                        'X-App-Access-Ts': ts,
                        'X-App-Access-Sig': signature,
                    },
                    data: bodyString,
                    transformRequest: [(data) => data],
                }),
            );
            
            return {
                token: response.data.token,
                ttl: response.data.ttl,
            };
        } catch (error) {
            console.error('Sumsub API Error:', error.response?.data || error.message);
            throw new Error(`Failed to get Sumsub token: ${error.response?.data?.description || error.message}`);
        }
    }


    async checkDigest(req: any, secretKey: string) {
        const algoMap: Record<string, string> = {
            'hmac_sha1_hex': 'sha1',
            'hmac_sha256_hex': 'sha256',
            'hmac_sha512_hex': 'sha512',
        };

        // Express headers are lowercase
        const algo = algoMap[(req.headers['x-payload-digest-alg'] || '').toLowerCase()];
        if (!algo) {
            throw new Error('Unsupported algorithm');
        }
        const calculatedDigest = crypto
            .createHmac(algo, secretKey)
            .update(req.body) // req.body is Buffer if using bodyParser.raw
            .digest('hex');

        return calculatedDigest === req.headers['x-payload-digest'];
    }

    async handleSumsubWebhook(body: any, headers: any) {
        // Extract relevant fields from webhook
        const { externalUserId, applicantId, reviewResult, type } = body;
        if (type !== 'applicantReviewed' || !externalUserId || !reviewResult) {
            return { status: 'ignored' };
        }

        // Map reviewAnswer to status
        let newStatus: 'approved' | 'rejected' | undefined;
        if (reviewResult.reviewAnswer === 'GREEN') newStatus = 'approved';
        else if (reviewResult.reviewAnswer === 'RED') newStatus = 'rejected';
        else newStatus = undefined;

        // Find KYC record by userId
        const kyc = await this.kycRepo.findOne({
            where: { user: { id: Number(externalUserId) } },
            relations: ['user'],
        });
        if (!kyc) {
            return { status: 'not-found' };
        }

        // Update KYC fields
        kyc.status = newStatus ?? kyc.status;
        kyc.applicantId = applicantId;
        kyc.reviewAnswer = reviewResult.reviewAnswer;
        kyc.reviewRejectType = reviewResult.reviewRejectType;
        kyc.reviewRejectReason = reviewResult.reviewRejectReason;
        kyc.webhookPayload = body;
        await this.kycRepo.save(kyc);

        return { status: 'updated', kycId: kyc.id, newStatus };
    }
}
