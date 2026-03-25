import { Column, Entity, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { NotificationChannel } from '../../../common/enums/notification.enums';

@Entity({ name: 'queue_config' })
@Unique(['channel'])
export class QueueConfigEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({
        type: 'enum',
        enum: NotificationChannel,
    })
    channel!: NotificationChannel;

    @Column({ type: 'int', default: 100 })
    max!: number; // max jobs per duration

    @Column({ type: 'int', default: 60_000 })
    duration!: number; // ms window

    @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
    createdAt!: Date;

    @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
    updatedAt!: Date;
}
