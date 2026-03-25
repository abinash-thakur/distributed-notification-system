import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../common/entities/base.entity';
import { NotificationEntity } from '../../notification/entities/notification.entity';

@Entity({ name: 'users' })
export class UserEntity extends BaseEntity {
    @Column({ unique: true })
    email!: string;

    @Column({ name: 'phone_number', nullable: true })
    phoneNumber?: string;

    @Column({ name: 'push_token', nullable: true })
    pushToken?: string;

    @OneToMany(() => NotificationEntity, (notification) => notification.user)
    notifications!: NotificationEntity[];
}
