import {
    BadRequestException,
    Body,
    Controller,
    HttpCode,
    HttpStatus,
    Post,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
    NotificationPriority,
    NotificationChannel,
    NotificationStatus,
} from '../../common/enums/notification.enums';
import { NotificationJobPayload } from '../../common/types/notification-job.type';
import { QueueService } from '../../queues/queue.service';
import { EnqueueLoadDto } from './dto/enqueue-load.dto';
import { EnqueueDlqDto } from './dto/enqueue-dlq.dto';
import { NotificationRepository } from '../notification/notification.repository';

@ApiTags('load')
@Controller('load')
export class LoadTestController {
    constructor(
        private readonly queueService: QueueService,
        private readonly notificationRepository: NotificationRepository,
    ) {}

    @Post('enqueue')
    @HttpCode(HttpStatus.ACCEPTED)
    @ApiOperation({ summary: 'Enqueue a burst of synthetic jobs for load testing' })
    async enqueueBurst(@Body() dto: EnqueueLoadDto) {
        const pool =
            dto.userIds && dto.userIds.length > 0
                ? dto.userIds
                : [dto.userId ?? '00000000-0000-0000-0000-000000000000'];

        const overrideCounts = {
            email: dto.emailCount ?? 0,
            sms: dto.smsCount ?? 0,
            push: dto.pushCount ?? 0,
        };
        const hasOverrides = Object.values(overrideCounts).some((count) => count > 0);

        const counts = hasOverrides
            ? overrideCounts
            : { email: dto.count, sms: 0, push: 0 };

        const total = counts.email + counts.sms + counts.push;
        if (total <= 0) {
            throw new BadRequestException('At least one channel count must be greater than zero');
        }

        const now = Date.now();
        const jobs: NotificationJobPayload[] = [
            ...this.buildJobs(NotificationChannel.EMAIL, counts.email, pool, now),
            ...this.buildJobs(NotificationChannel.SMS, counts.sms, pool, now),
            ...this.buildJobs(NotificationChannel.PUSH, counts.push, pool, now),
        ].filter(Boolean);

        // Persist notifications up front so the UI timeline shows them immediately.
        await this.notificationRepository.bulkInsert(
            jobs.map((job) => ({
                requestId: job.requestId,
                userId: job.userId,
                channel: job.channel,
                priority: job.priority,
                status: NotificationStatus.PENDING,
                payload: { message: job.message, source: job.payload?.source ?? 'load-test' },
            })),
        );

        await this.queueService.enqueueMany(jobs);

        const dlqCount = dto.dlqCount ?? 0;
        if (dlqCount > 0) {
            await this.queueService.enqueueDlqSamples(dlqCount);
        }

        return {
            accepted: jobs.length + dlqCount,
            breakdown: {
                email: counts.email,
                sms: counts.sms,
                push: counts.push,
                dlq: dlqCount,
            },
        };
    }

    @Post('enqueue-dlq')
    @HttpCode(HttpStatus.ACCEPTED)
    @ApiOperation({ summary: 'Enqueue synthetic dead-letter jobs for demo/visualization' })
    async enqueueDlq(@Body() dto: EnqueueDlqDto) {
        await this.queueService.enqueueDlqSamples(dto.count);
        return { accepted: dto.count, channel: 'DLQ' };
    }

    private buildJobs(
        channel: NotificationChannel,
        count: number,
        pool: string[],
        now: number,
    ): NotificationJobPayload[] {
        if (count <= 0) return [];
        return Array.from({ length: count }, (_, i) => ({
            requestId: `load-${channel.toLowerCase()}-${now}-${i}`,
            userId: pool[i % pool.length],
            channel,
            message: 'Load test ping',
            priority: NotificationPriority.MEDIUM,
            payload: { source: 'load-test' },
        }));
    }
}
