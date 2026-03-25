import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Job, JobsOptions, Queue, JobsOptions as BullJobsOptions } from 'bullmq';
import { NotificationJobPayload } from '../common/types/notification-job.type';
import { NotificationChannel, NotificationPriority } from '../common/enums/notification.enums';
import {
    CHANNEL_QUEUE_MAP,
    DEFAULT_JOB_ATTEMPTS,
    DEFAULT_JOB_BACKOFF_DELAY,
    DLQ_QUEUE,
    PRIORITY_SCORE,
} from '../config/queue.constants';
import { QueueCountsDto, QueueMetricsResponseDto } from './dto/queue-metrics.dto';
import { NotFoundException } from '@nestjs/common';

const JOB_ID_SEPARATOR = '__';

@Injectable()
export class QueueService {
    constructor(
        @InjectQueue(CHANNEL_QUEUE_MAP.EMAIL)
        private readonly emailQueue: Queue<NotificationJobPayload>,
        @InjectQueue(CHANNEL_QUEUE_MAP.SMS)
        private readonly smsQueue: Queue<NotificationJobPayload>,
        @InjectQueue(CHANNEL_QUEUE_MAP.PUSH)
        private readonly pushQueue: Queue<NotificationJobPayload>,
        @InjectQueue(DLQ_QUEUE)
        private readonly dlqQueue: Queue<NotificationJobPayload>,
    ) {}

    async enqueue(payload: NotificationJobPayload): Promise<Job<NotificationJobPayload>> {
        const queue = this.getQueue(payload.channel);
        const options: JobsOptions = {
            jobId: this.buildJobId(payload.requestId, payload.channel),
            attempts: DEFAULT_JOB_ATTEMPTS,
            removeOnComplete: false,
            removeOnFail: false,
            priority: PRIORITY_SCORE[payload.priority],
            backoff: {
                type: 'exponential',
                delay: DEFAULT_JOB_BACKOFF_DELAY,
            },
        };

        return queue.add(payload.channel, payload, options);
    }

    async enqueueMany(payloads: NotificationJobPayload[]): Promise<void> {
        if (!payloads.length) return;
        const grouped: Record<string, NotificationJobPayload[]> = payloads.reduce(
            (acc, job) => {
                const key = job.channel;
                acc[key] = acc[key] ? [...acc[key], job] : [job];
                return acc;
            },
            {} as Record<string, NotificationJobPayload[]>,
        );

        await Promise.all(
            Object.entries(grouped).map(async ([channel, jobs]) => {
                const queue = this.getQueue(channel as NotificationJobPayload['channel']);
                const bulk = jobs.map((payload, idx) => ({
                    name: payload.channel,
                    data: payload,
                    opts: this.buildJobOptions(payload, idx, jobs.length),
                }));
                await queue.addBulk(bulk);
            }),
        );
    }

    async moveToDlq(payload: NotificationJobPayload, reason: string): Promise<Job<NotificationJobPayload>> {
        return this.dlqQueue.add('dead-letter', payload, {
            removeOnComplete: false,
            removeOnFail: false,
            jobId: this.buildDlqJobId(payload.requestId, payload.channel),
            backoff: undefined,
            attempts: 1,
            keepLogs: 10,
            stackTraceLimit: 10,
        });
    }

    async requeueFromDlq(requestId: string, channel: NotificationChannel): Promise<void> {
        const dlqJobId = this.buildDlqJobId(requestId, channel);
        const job = await this.dlqQueue.getJob(dlqJobId);
        if (!job) {
            throw new NotFoundException('DLQ job not found');
        }
        const targetQueue = this.getQueue(channel);
        await targetQueue.add(job.data.channel, job.data, {
            jobId: this.buildJobId(job.data.requestId, job.data.channel),
            attempts: DEFAULT_JOB_ATTEMPTS,
            removeOnComplete: false,
            removeOnFail: false,
            priority: PRIORITY_SCORE[job.data.priority],
            backoff: {
                type: 'exponential',
                delay: DEFAULT_JOB_BACKOFF_DELAY,
            },
        });
        await job.remove();
    }

    /**
     * Demo helper: enqueue synthetic dead-letter items to visualize DLQ in the UI.
     */
    async enqueueDlqSamples(count: number): Promise<void> {
        const jobs = Array.from({ length: count }, (_, i) => ({
            name: 'dead-letter',
            data: {
                requestId: `dlq-demo-${Date.now()}-${i}`,
                userId: '00000000-0000-0000-0000-000000000000',
                channel: NotificationChannel.EMAIL,
                message: 'Demo DLQ entry',
                priority: NotificationPriority.LOW,
                payload: { reason: 'demo' },
            },
            opts: {
                jobId: `dlq-demo-${Date.now()}-${i}`,
                removeOnComplete: false,
                removeOnFail: false,
                attempts: 1,
            } satisfies BullJobsOptions,
        }));
        await this.dlqQueue.addBulk(jobs);
    }

    private getQueue(channel: NotificationJobPayload['channel']): Queue<NotificationJobPayload> {
        switch (channel) {
            case 'EMAIL':
                return this.emailQueue;
            case 'SMS':
                return this.smsQueue;
            case 'PUSH':
                return this.pushQueue;
            default:
                throw new Error(`Unsupported channel ${channel}`);
        }
    }

    private buildJobId(requestId: string, channel: NotificationJobPayload['channel']): string {
        return `${requestId}${JOB_ID_SEPARATOR}${channel}`;
    }

    private buildDlqJobId(requestId: string, channel: NotificationJobPayload['channel']): string {
        return `${this.buildJobId(requestId, channel)}${JOB_ID_SEPARATOR}dlq`;
    }

    private buildJobOptions(payload: NotificationJobPayload, index?: number, total?: number): BullJobsOptions {
        return {
            jobId: this.buildJobId(payload.requestId, payload.channel),
            attempts: DEFAULT_JOB_ATTEMPTS,
            removeOnComplete: false,
            removeOnFail: false,
            priority: PRIORITY_SCORE[payload.priority],
            backoff: {
                type: 'exponential',
                delay: DEFAULT_JOB_BACKOFF_DELAY,
            },
            delay: 0,
        };
    }

    async getMetrics(): Promise<QueueMetricsResponseDto> {
        const queues: Array<{ name: string; queue: Queue<NotificationJobPayload> }> = [
            { name: CHANNEL_QUEUE_MAP.EMAIL, queue: this.emailQueue },
            { name: CHANNEL_QUEUE_MAP.SMS, queue: this.smsQueue },
            { name: CHANNEL_QUEUE_MAP.PUSH, queue: this.pushQueue },
            { name: DLQ_QUEUE, queue: this.dlqQueue },
        ];

        const counts = await Promise.all(
            queues.map(async ({ name, queue }) => this.buildCounts(name, queue).catch(() => this.emptyCounts(name))),
        );

        const totals = counts.reduce(
            (acc, curr) => ({
                waiting: acc.waiting + curr.waiting,
                active: acc.active + curr.active,
                delayed: acc.delayed + curr.delayed,
                failed: acc.failed + curr.failed,
                completed: acc.completed + curr.completed,
                paused: acc.paused + curr.paused,
                queued: acc.queued + curr.queued,
                inFlight: acc.inFlight + curr.inFlight,
            }),
            {
                waiting: 0,
                active: 0,
                delayed: 0,
                failed: 0,
                completed: 0,
                paused: 0,
                queued: 0,
                inFlight: 0,
            },
        );

        return { queues: counts, totals };
    }

    private async buildCounts(
        name: string,
        queue: Queue<NotificationJobPayload>,
    ): Promise<QueueCountsDto> {
        const jobCounts = await queue.getJobCounts(
            'waiting',
            'prioritized', // jobs with priority live here until promoted
            'active',
            'delayed',
            'failed',
            'completed',
            'paused',
        );

        // BullMQ stores prioritized jobs separately; treat them as waiting for UI totals.
        const prioritized = (jobCounts as Record<string, number | undefined>).prioritized ?? 0;
        const waiting = (jobCounts.waiting ?? 0) + prioritized;

        return {
            name,
            waiting,
            active: jobCounts.active ?? 0,
            delayed: jobCounts.delayed ?? 0,
            failed: jobCounts.failed ?? 0,
            completed: jobCounts.completed ?? 0,
            paused: jobCounts.paused ?? 0,
            queued: waiting + (jobCounts.delayed ?? 0),
            inFlight:
                waiting +
                (jobCounts.active ?? 0) +
                (jobCounts.delayed ?? 0),
        };
    }

    private emptyCounts(name: string): QueueCountsDto {
        return {
            name,
            waiting: 0,
            active: 0,
            delayed: 0,
            failed: 0,
            completed: 0,
            paused: 0,
            queued: 0,
            inFlight: 0,
        };
    }
}
