import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, QueryDeepPartialEntity } from 'typeorm';
import { NotificationChannel, NotificationStatus } from '../../common/enums/notification.enums';
import { DeliveryLogEntity } from './entities/delivery-log.entity';
import { NotificationEntity } from './entities/notification.entity';

@Injectable()
export class NotificationRepository {
    constructor(
        @InjectRepository(NotificationEntity)
        private readonly notificationRepository: Repository<NotificationEntity>,
        @InjectRepository(DeliveryLogEntity)
        private readonly deliveryLogRepository: Repository<DeliveryLogEntity>,
    ) {}

    async createNotification(
        notification: Omit<
            NotificationEntity,
            'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'user'
        >,
    ): Promise<NotificationEntity> {
        const entity = this.notificationRepository.create(notification);
        return this.notificationRepository.save(entity);
    }

    async findByRequestIdAndChannel(
        requestId: string,
        channel: NotificationChannel,
    ): Promise<NotificationEntity | null> {
        return this.notificationRepository.findOne({
            where: { requestId, channel },
        });
    }

    async findByRequestId(requestId: string): Promise<NotificationEntity[]> {
        return this.notificationRepository.find({
            where: { requestId },
            order: {
                createdAt: 'ASC',
            },
        });
    }

    async findByUserId(userId: string): Promise<NotificationEntity[]> {
        return this.notificationRepository.find({
            where: { userId },
            order: {
                createdAt: 'DESC',
            },
        });
    }

    async findRecent(limit = 200): Promise<NotificationEntity[]> {
        return this.notificationRepository.find({
            order: { createdAt: 'DESC' },
            take: limit,
        });
    }

    async findPaged(options: {
        page: number;
        pageSize: number;
        channel?: NotificationChannel;
        status?: NotificationStatus;
        userId?: string;
        requestId?: string;
    }): Promise<{ data: NotificationEntity[]; total: number }> {
        const qb = this.notificationRepository
            .createQueryBuilder('n')
            .orderBy('n.createdAt', 'DESC')
            .skip((options.page - 1) * options.pageSize)
            .take(options.pageSize);

        if (options.channel) {
            qb.andWhere('n.channel = :channel', { channel: options.channel });
        }
        if (options.status) {
            qb.andWhere('n.status = :status', { status: options.status });
        }
        if (options.userId) {
            qb.andWhere('n.userId = :userId', { userId: options.userId });
        }
        if (options.requestId) {
            qb.andWhere('n.requestId = :requestId', { requestId: options.requestId });
        }

        const [data, total] = await qb.getManyAndCount();
        return { data, total };
    }

    async updateStatus(
        requestId: string,
        channel: NotificationChannel,
        status: NotificationStatus,
    ): Promise<void> {
        await this.notificationRepository.update({ requestId, channel }, { status });
    }

    async addDeliveryLog(
        log: Omit<
            DeliveryLogEntity,
            'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'notification'
        >,
    ): Promise<DeliveryLogEntity> {
        const entity = this.deliveryLogRepository.create(log);
        return this.deliveryLogRepository.save(entity);
    }

    async getLatestLogs(
        notificationIds: string[],
    ): Promise<Record<string, { attempts?: number; lastError?: string | null }>> {
        if (!notificationIds.length) return {};
        const rows = await this.deliveryLogRepository
            .createQueryBuilder('log')
            .select('log.notificationId', 'notificationId')
            .addSelect('log.errorMessage', 'errorMessage')
            .addSelect("(log.metadata ->> 'attempt')::int", 'attempt')
            .where('log.notificationId IN (:...ids)', { ids: notificationIds })
            .orderBy('log.createdAt', 'DESC')
            .getRawMany<{ notificationId: string; errorMessage: string | null; attempt: number | null }>();

        const map: Record<string, { attempts?: number; lastError?: string | null }> = {};
        for (const row of rows) {
            if (!map[row.notificationId]) {
                map[row.notificationId] = {
                    attempts: row.attempt ?? undefined,
                    lastError: row.errorMessage ?? null,
                };
            }
        }
        return map;
    }

    async bulkInsert(
        notifications: Array<
            Omit<
                NotificationEntity,
                'id' | 'createdAt' | 'updatedAt' | 'deletedAt' | 'user'
            >
        >,
    ): Promise<void> {
        if (!notifications.length) return;

        // Postgres has a parameter limit (65535); chunk to stay under it during large load tests.
        const chunkSize = 1000;
        for (let i = 0; i < notifications.length; i += chunkSize) {
            const slice = notifications.slice(i, i + chunkSize);
            await this.notificationRepository
                .createQueryBuilder()
                .insert()
                .into(NotificationEntity)
                .values(slice as QueryDeepPartialEntity<NotificationEntity>[])
                .orIgnore()
                .execute();
        }
    }

    async getStatusCounts(): Promise<Record<NotificationStatus, number>> {
        const rows = await this.notificationRepository
            .createQueryBuilder('n')
            .select('n.status', 'status')
            .addSelect('COUNT(*)', 'count')
            .groupBy('n.status')
            .getRawMany<{ status: NotificationStatus; count: string }>();

        const base: Record<NotificationStatus, number> = {
            [NotificationStatus.PENDING]: 0,
            [NotificationStatus.SENT]: 0,
            [NotificationStatus.FAILED]: 0,
            [NotificationStatus.DLQ]: 0,
        };

        for (const row of rows) {
            base[row.status] = Number(row.count);
        }
        return base;
    }
}
