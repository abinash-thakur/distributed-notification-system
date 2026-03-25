import { Column, Entity, JoinColumn, OneToOne } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { UserEntity } from '../../user/entities/user.entity';

@Entity({ name: 'preferences' })
export class PreferenceEntity extends BaseEntity {
    @Column('uuid', { name: 'user_id', unique: true })
    userId!: string;

    @Column({ name: 'email_enabled', default: true })
    emailEnabled!: boolean;

    @Column({ name: 'sms_enabled', default: true })
    smsEnabled!: boolean;

    @Column({ name: 'push_enabled', default: true })
    pushEnabled!: boolean;

    @OneToOne(() => UserEntity)
    @JoinColumn({ name: 'user_id' })
    user!: UserEntity;
}
