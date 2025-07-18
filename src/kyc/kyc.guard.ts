import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { KycService } from './kyc.service';

@Injectable()
export class KycGuard implements CanActivate {
  constructor(private readonly kycService: KycService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest();
    const userId = req.user.userId;
    const kyc = await this.kycService.findByUserId(userId);
    return kyc?.status === 'approved';
  }
}
