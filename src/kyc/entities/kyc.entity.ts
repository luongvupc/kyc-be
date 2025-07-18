import { Entity, PrimaryGeneratedColumn, Column, OneToOne, JoinColumn } from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity()
export class Kyc {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => User)
  @JoinColumn()
  user: User;

  @Column()
  fullName: string;

  @Column()
  idNumber: string;

  @Column({ nullable: true })
  frontIdImage: string;

  @Column({ nullable: true })
  backIdImage: string;

  @Column({ default: 'pending' }) // 'pending' | 'approved' | 'rejected'
  status: string;
}
