import {
    BadRequestException,
    Injectable,
    Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
    NotificationChannel,
    NotificationStatus,
} from '../../common/enums/notification.enums';
import { NotificationJobPayload } from '../../common/types/notification-job.type';
import { QueueService } from '../../queues/queue.service';
import { PreferenceService } from '../preference/preference.service';
import { UserService } from '../user/user.service';
import { SendNotificationDto } from './dto/send-notification.dto';
import { NotificationRepository } from './notification.repository';

@Injectable()
export class NotificationService {
    private readonly logger = new Logger(NotificationService.name);

    constructor(
        private readonly userService: UserService,
        private readonly preferenceService: PreferenceService,
        private readonly queueService: QueueService,
        private readonly notificationRepository: NotificationRepository,
        private readonly configService: ConfigService,
    ) {}

    async sendNotification(dto: SendNotificationDto): Promise<{
        requestId: string;
        acceptedChannels: NotificationChannel[];
    }> {
        await this.userService.getById(dto.userId);
        const acceptedChannels: NotificationChannel[] = [];

        const enabledChannels = await this.preferenceService.filterEnabledChannels(
            dto.userId,
            dto.channels,
        );

        if (enabledChannels.length === 0) {
            throw new BadRequestException('No enabled channels found for this user');
        }

        for (const channel of enabledChannels) {
            const existing = await this.notificationRepository.findByRequestIdAndChannel(
                dto.requestId,
                channel,
            );

            if (existing) {
                this.logger.warn(
                    `Skipping duplicate notification for requestId=${dto.requestId} channel=${channel}`,
                );
                continue;
            }

            const record = await this.notificationRepository.createNotification({
                requestId: dto.requestId,
                userId: dto.userId,
                channel,
                priority: dto.priority,
                status: NotificationStatus.PENDING,
                payload: {
                    message: dto.message,
                },
            });

            const payload: NotificationJobPayload = {
                requestId: dto.requestId,
                userId: dto.userId,
                channel,
                message: dto.message,
                priority: dto.priority,
            };

            await this.queueService.enqueue(payload);

            const autoComplete = this.configService.get<string>('DEMO_AUTOCOMPLETE') === 'true';
            if (autoComplete) {
                await this.notificationRepository.updateStatus(
                    dto.requestId,
                    channel,
                    NotificationStatus.SENT,
                );
                await this.notificationRepository.addDeliveryLog({
                    notificationId: record.id,
                    provider: channel,
                    status: NotificationStatus.SENT,
                    metadata: {
                        demoAutoComplete: true,
                    },
                });
                acceptedChannels.push(channel);
            } else {
                await this.notificationRepository.addDeliveryLog({
                    notificationId: record.id,
                    provider: channel,
                    status: NotificationStatus.PENDING,
                    metadata: {
                        queueAccepted: true,
                    },
                });
                acceptedChannels.push(channel);
            }
        }

        return {
            requestId: dto.requestId,
            acceptedChannels,
        };
    }

    async getByRequestId(requestId: string) {
        const notifications = await this.notificationRepository.findByRequestId(requestId);
        return this.attachLogMeta(notifications);
    }

    async getByUserId(userId: string) {
        await this.userService.getById(userId);
        const notifications = await this.notificationRepository.findByUserId(userId);
        return this.attachLogMeta(notifications);
    }

    async getRecent(limit = 200) {
        const notifications = await this.notificationRepository.findRecent(limit);
        return this.attachLogMeta(notifications);
    }

    async getPaged(query: {
        page: number;
        pageSize: number;
        channel?: NotificationChannel;
        status?: NotificationStatus;
        userId?: string;
        requestId?: string;
    }) {
        const page = query.page > 0 ? query.page : 1;
        const pageSize = query.pageSize > 0 ? query.pageSize : 20;
        const { data, total } = await this.notificationRepository.findPaged({ ...query, page, pageSize });
        const enriched = await this.attachLogMeta(data);
        return { data: enriched, total };
    }

    async getSummary() {
        const counts = await this.notificationRepository.getStatusCounts();
        const total = Object.values(counts).reduce((acc, curr) => acc + curr, 0);
        return {
            total,
            sent: counts[NotificationStatus.SENT],
            pending: counts[NotificationStatus.PENDING],
            failed: counts[NotificationStatus.FAILED],
            dlq: counts[NotificationStatus.DLQ],
        };
    }

    private async attachLogMeta<T extends { id: string }>(
        notifications: T[],
    ): Promise<Array<T & { attempts?: number; lastError?: string | null }>> {
        const ids = notifications.map((n) => n.id);
        const logs = await this.notificationRepository.getLatestLogs(ids);
        return notifications.map((n) => ({
            ...n,
            attempts: logs[n.id]?.attempts,
            lastError: logs[n.id]?.lastError ?? null,
        }));
    }
}
