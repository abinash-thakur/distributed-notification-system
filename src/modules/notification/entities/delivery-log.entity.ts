import {
        Column,
        Entity,
        JoinColumn,
        ManyToOne,
} from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { NotificationEntity } from './notification.entity';

@Entity({ name: 'delivery_logs' })
export class DeliveryLogEntity extends BaseEntity {
        @Column('uuid', { name: 'notification_id' })
        notificationId!: string;

        @Column()
        provider!: string;

        @Column()
        status!: string;

        @Column({ name: 'error_message', type: 'text', nullable: true })
        errorMessage?: string;

        @Column({ type: 'jsonb', nullable: true })
        metadata?: Record<string, unknown>;

        @ManyToOne(() => NotificationEntity, { onDelete: 'CASCADE' })
        @JoinColumn({ name: 'notification_id' })
        notification!: NotificationEntity;
}
