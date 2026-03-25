import { WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import {
    NotificationChannel,
    NotificationStatus,
} from '../common/enums/notification.enums';
import { NotificationJobPayload } from '../common/types/notification-job.type';
import { NotificationRepository } from '../modules/notification/notification.repository';
import { NotificationProvider } from '../providers/interfaces/notification-provider.interface';
import { QueueService } from '../queues/queue.service';
import { RateLimiterService } from '../queues/rate-limiter.service';

export abstract class BaseWorker extends WorkerHost {
    protected readonly logger = new Logger(this.constructor.name);

    constructor(
        private readonly provider: NotificationProvider,
        private readonly notificationRepository: NotificationRepository,
        private readonly queueService: QueueService,
        private readonly rateLimiterService: RateLimiterService,
    ) {
        super();
    }

    protected async handle(
        job: Job<NotificationJobPayload>,
        channel: NotificationChannel,
    ): Promise<void> {
        try {
            // Enforce dynamic rate limits driven by DB-backed config
            await this.rateLimiterService.take(channel);

            await this.provider.send(job.data);
            await this.notificationRepository.updateStatus(
                job.data.requestId,
                channel,
                NotificationStatus.SENT,
            );
            const notification = await this.notificationRepository.findByRequestIdAndChannel(
                job.data.requestId,
                channel,
            );

            if (notification) {
                await this.notificationRepository.addDeliveryLog({
                    notificationId: notification.id,
                    provider: channel,
                    status: NotificationStatus.SENT,
                    metadata: {
                        attempt: job.attemptsMade + 1,
                    },
                });
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Unknown worker failure';
            const isFinalAttempt = job.attemptsMade + 1 >= (job.opts.attempts ?? 1);

            if (isFinalAttempt) {
                await this.notificationRepository.updateStatus(
                    job.data.requestId,
                    channel,
                    NotificationStatus.FAILED,
                );

                const notification = await this.notificationRepository.findByRequestIdAndChannel(
                    job.data.requestId,
                    channel,
                );

                if (notification) {
                    await this.notificationRepository.addDeliveryLog({
                        notificationId: notification.id,
                        provider: channel,
                        status: NotificationStatus.FAILED,
                        errorMessage: message,
                        metadata: {
                            attempt: job.attemptsMade + 1,
                        },
                    });
                }
            }

            this.logger.error(
                `Job failed for requestId=${job.data.requestId} channel=${channel}: ${message}`,
            );
            throw error;
        }
    }
}
