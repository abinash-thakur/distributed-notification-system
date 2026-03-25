import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CHANNEL_QUEUE_MAP, DLQ_QUEUE } from '../config/queue.constants';
import { DeliveryLogEntity } from '../modules/notification/entities/delivery-log.entity';
import { NotificationEntity } from '../modules/notification/entities/notification.entity';
import { NotificationRepository } from '../modules/notification/notification.repository';
import { EmailProvider } from '../providers/email.provider';
import { PushProvider } from '../providers/push.provider';
import { SmsProvider } from '../providers/sms.provider';
import { QueueConfigModule } from '../modules/queue-config/queue-config.module';
import { EmailWorker } from '../workers/email.worker';
import { PushWorker } from '../workers/push.worker';
import { SmsWorker } from '../workers/sms.worker';
import { DlqWorker } from '../workers/dlq.worker';
import { QueueService } from './queue.service';
import { QueueController } from './queue.controller';
import { QueueGateway } from './queue.gateway';
import { RateLimiterService } from './rate-limiter.service';

const rateLimitedQueueConfig = (name: string) =>
    BullModule.registerQueueAsync({
        name,
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (configService: ConfigService) => ({
            name,
            defaultJobOptions: {
                removeOnComplete: false, // keep jobs so metrics show completed/pending totals in UI
                removeOnFail: false,
            },
            // Leave limiter undefined; per-channel throttling is enforced dynamically in workers via RateLimiterService
            limiter: undefined,
        }),
    });

@Module({
    imports: [
        TypeOrmModule.forFeature([NotificationEntity, DeliveryLogEntity]),
        QueueConfigModule,
        rateLimitedQueueConfig(CHANNEL_QUEUE_MAP.EMAIL),
        rateLimitedQueueConfig(CHANNEL_QUEUE_MAP.SMS),
        rateLimitedQueueConfig(CHANNEL_QUEUE_MAP.PUSH),
        rateLimitedQueueConfig(DLQ_QUEUE),
    ],
    controllers: [QueueController],
    providers: [
        QueueService,
        QueueGateway,
        NotificationRepository,
        EmailProvider,
        SmsProvider,
        PushProvider,
        EmailWorker,
        SmsWorker,
        PushWorker,
        DlqWorker,
        RateLimiterService,
    ],
    exports: [QueueService],
})
export class QueueModule {}
