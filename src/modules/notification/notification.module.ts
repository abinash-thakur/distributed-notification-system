import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QueueModule } from '../../queues/queue.module';
import { PreferenceModule } from '../preference/preference.module';
import { UserModule } from '../user/user.module';
import { DeliveryLogEntity } from './entities/delivery-log.entity';
import { NotificationEntity } from './entities/notification.entity';
import { NotificationController } from './notification.controller';
import { NotificationRepository } from './notification.repository';
import { NotificationService } from './notification.service';

@Module({
    imports: [
        TypeOrmModule.forFeature([NotificationEntity, DeliveryLogEntity]),
        UserModule,
        PreferenceModule,
        QueueModule,
    ],
    controllers: [NotificationController],
    providers: [NotificationService, NotificationRepository],
    exports: [NotificationRepository],
})
export class NotificationModule {}
