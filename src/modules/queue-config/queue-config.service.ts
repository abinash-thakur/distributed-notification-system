import { Injectable } from '@nestjs/common';
import { NotificationChannel } from '../../common/enums/notification.enums';
import { QueueConfigRepository } from './queue-config.repository';
import { UpdateQueueConfigDto } from './dto/update-queue-config.dto';

type ConfigCacheEntry = {
    value: { max: number; duration: number };
    expiresAt: number;
};

@Injectable()
export class QueueConfigService {
    private cache = new Map<NotificationChannel, ConfigCacheEntry>();
    private readonly ttlMs = 15_000;

    constructor(private readonly repo: QueueConfigRepository) {}

    async upsert(dto: UpdateQueueConfigDto) {
        const saved = await this.repo.upsertConfig(dto);
        this.cache.set(saved.channel, {
            value: { max: saved.max, duration: saved.duration },
            expiresAt: Date.now() + this.ttlMs,
        });
        return saved;
    }

    async get(channel: NotificationChannel): Promise<{ max: number; duration: number }> {
        const cached = this.cache.get(channel);
        if (cached && cached.expiresAt > Date.now()) {
            return cached.value;
        }
        const found = await this.repo.findByChannel(channel);
        const fallback = { max: 100, duration: 60_000 };
        const value = found ? { max: found.max, duration: found.duration } : fallback;
        this.cache.set(channel, { value, expiresAt: Date.now() + this.ttlMs });
        return value;
    }

    async getAll() {
        return this.repo.findAll();
    }
}
