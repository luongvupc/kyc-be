import { Injectable } from '@nestjs/common';

@Injectable()
export class ProfileService {
  getUserProfile(userId: string) {
    return {
      userId,
      bio: 'I love NestJS',
    };
  }
}
