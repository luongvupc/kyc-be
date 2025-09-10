// src/kyc/kyc.controller.ts
import {
    Controller,
    Post,
    UseInterceptors,
    UploadedFiles,
    Body,
    UseGuards,
    Req,
    Get,
    Patch,
    Param,
    BadRequestException,
  } from '@nestjs/common';
  import { FilesInterceptor } from '@nestjs/platform-express';
  import { diskStorage } from 'multer';
  import { extname } from 'path';
  import { JwtAuthGuard } from '../auth/jwt-auth.guard';
  import { KycService } from './kyc.service';
  import { Request } from 'express';
  import { RolesGuard } from '../auth/roles.guard';
  import { Roles } from '../auth/roles.decorator';
  import * as crypto from 'crypto';

  @Controller('kyc')
  export class KycController {
    constructor(private readonly kycService: KycService) {}
  
    @UseGuards(JwtAuthGuard)
    @Get('status')
    async getStatus(@Req() req: Request) {
      const userId = req.user['userId'];
      const kyc = await this.kycService.findByUserId(userId);
      return {
        status: kyc?.status ?? 'not_submitted'
      };
    }

    @UseGuards(JwtAuthGuard)
    @Post('submit')
    @UseInterceptors(
      FilesInterceptor('documents', 2, {
        storage: diskStorage({
          destination: './uploads/kyc',
          filename: (req, file, cb) => {
            const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
            cb(null, `${unique}${extname(file.originalname)}`);
          },
        }),
      }),
    )
    async submit(
      @UploadedFiles() files: Express.Multer.File[],
      @Body() body: any,
      @Req() req: Request,
    ) {
      const userId = req.user['userId'];
  
      return this.kycService.submitKyc(userId, body, {
        front: files[0]?.filename,
        back: files[1]?.filename,
      });
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    @Patch(':id/approve')
    async approve(@Param('id') id: number) {
      return this.kycService.updateStatus(id, 'approved');
    }

    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('admin')
    @Patch(':id/reject')
    async reject(@Param('id') id: number) {
      return this.kycService.updateStatus(id, 'rejected');
    }

    @UseGuards(JwtAuthGuard)
    @Get('sumsub-token')
    async sumsubToken(@Req() req: Request) {
      try {
        // Try to get userId from JWT first, fallback to query param
        const userId = req.user['userId'];
      
        if (!userId) {
          throw new BadRequestException('userId is required');
        }
        return this.kycService.getSumsubToken(Number(userId));
      } catch (error) {
        console.error('Sumsub token error:', error.message);
        throw new BadRequestException(error.message);
      }
    }

    @Post('webhook')
    async sumsubWebhook(@Req() req: Request) {
      const isValid = this.kycService.checkDigest(req, process.env.SUMSUB_SECRET_KEY!);
      if (!isValid) {
        return { status: 'forbidden' };
      }
      const body = JSON.parse(req.body.toString());
      return this.kycService.handleSumsubWebhook(body, req.headers);
    }
  }
  