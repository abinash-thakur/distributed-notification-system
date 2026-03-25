import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { NotificationJobPayload } from '../common/types/notification-job.type';
import { DLQ_QUEUE } from '../config/queue.constants';

@Processor(DLQ_QUEUE, {
    limiter: { max: 20, duration: 60_000 },
})
export class DlqWorker extends WorkerHost {
    private readonly logger = new Logger(DlqWorker.name);

    async process(job: Job<NotificationJobPayload>): Promise<void> {
        this.logger.warn(
            `DLQ received requestId=${job.data.requestId} channel=${job.data.channel}`,
        );
    }

    @OnWorkerEvent('completed')
    onCompleted(job: Job<NotificationJobPayload>): void {
        this.logger.warn(
            `DLQ job stored for requestId=${job.data.requestId} channel=${job.data.channel}`,
        );
    }
}
