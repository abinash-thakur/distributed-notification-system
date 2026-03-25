import {
        Column,
        Entity,
        Index,
        JoinColumn,
        ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import {
        NotificationChannel,
        NotificationPriority,
        NotificationStatus,
} from '../../../common/enums/notification.enums';
import { UserEntity } from '../../user/entities/user.entity';

@Entity({ name: 'notifications' })
@Index(['requestId', 'channel'], { unique: true })
export class NotificationEntity extends BaseEntity {
        @Column({ name: 'request_id' })
        requestId!: string;

        @Column('uuid', { name: 'user_id' })
        userId!: string;

        @Column({
                type: 'enum',
                enum: NotificationChannel,
        })
        channel!: NotificationChannel;

        @Column({
                type: 'enum',
                enum: NotificationStatus,
                default: NotificationStatus.PENDING,
        })
        status!: NotificationStatus;

        @Column({
                type: 'enum',
                enum: NotificationPriority,
        })
        priority!: NotificationPriority;

        @Column({ type: 'jsonb' })
        payload!: Record<string, unknown>;

        @ManyToOne(() => UserEntity, (user) => user.notifications, { eager: false })
        @JoinColumn({ name: 'user_id' })
        user!: UserEntity;
}
