import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity()
export class Kyc {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => User)
  @JoinColumn()
  user: User;

  @Column({ nullable: true })
  fullName: string;

  @Column({ nullable: true})
  idNumber: string;

  @Column({ nullable: true })
  frontIdImage: string;

  @Column({ nullable: true })
  backIdImage: string;

  @Column({ default: 'pending' }) // 'pending' | 'approved' | 'rejected'
  status: string;

  @Column({ nullable: true })
  applicantId: string;

  @Column({ nullable: true })
  reviewAnswer: string;

  @Column({ nullable: true })
  reviewRejectType: string;

  @Column({ nullable: true })
  reviewRejectReason: string;

  @Column('jsonb', { nullable: true })
  webhookPayload: any;
}
