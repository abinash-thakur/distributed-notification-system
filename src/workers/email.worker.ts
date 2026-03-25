import { Processor } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { NotificationChannel } from '../common/enums/notification.enums';
import { CHANNEL_QUEUE_MAP } from '../config/queue.constants';
import { NotificationJobPayload } from '../common/types/notification-job.type';
import { NotificationRepository } from '../modules/notification/notification.repository';
import { EmailProvider } from '../providers/email.provider';
import { QueueService } from '../queues/queue.service';
import { BaseWorker } from './base.worker';
import { RateLimiterService } from '../queues/rate-limiter.service';

@Processor(CHANNEL_QUEUE_MAP.EMAIL, {
    concurrency: 20,
})
export class EmailWorker extends BaseWorker {
    constructor(
        emailProvider: EmailProvider,
        notificationRepository: NotificationRepository,
        queueService: QueueService,
        rateLimiterService: RateLimiterService,
    ) {
        super(emailProvider, notificationRepository, queueService, rateLimiterService);
    }

    async process(job: Job<NotificationJobPayload>): Promise<void> {
        await this.handle(job, NotificationChannel.EMAIL);
    }
}
