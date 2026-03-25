import { Processor } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { NotificationChannel } from '../common/enums/notification.enums';
import { NotificationJobPayload } from '../common/types/notification-job.type';
import { CHANNEL_QUEUE_MAP } from '../config/queue.constants';
import { NotificationRepository } from '../modules/notification/notification.repository';
import { SmsProvider } from '../providers/sms.provider';
import { QueueService } from '../queues/queue.service';
import { BaseWorker } from './base.worker';
import { RateLimiterService } from '../queues/rate-limiter.service';

@Processor(CHANNEL_QUEUE_MAP.SMS, {
    concurrency: 10,
})
export class SmsWorker extends BaseWorker {
    constructor(
        smsProvider: SmsProvider,
        notificationRepository: NotificationRepository,
        queueService: QueueService,
        rateLimiterService: RateLimiterService,
    ) {
        super(smsProvider, notificationRepository, queueService, rateLimiterService);
    }

    async process(job: Job<NotificationJobPayload>): Promise<void> {
        await this.handle(job, NotificationChannel.SMS);
    }
}
