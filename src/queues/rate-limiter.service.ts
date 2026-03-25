import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { NotificationChannel } from '../common/enums/notification.enums';
import { QueueConfigService } from '../modules/queue-config/queue-config.service';

@Injectable()
export class RateLimiterService {
    private readonly redis: Redis;
    private readonly prefix: string;

    constructor(
        configService: ConfigService,
        private readonly queueConfigService: QueueConfigService,
    ) {
        this.prefix = configService.get<string>('queue.prefix') ?? 'notification-system';
        this.redis = new Redis({
            host: configService.get<string>('redis.host'),
            port: configService.get<number>('redis.port'),
            password: configService.get<string>('redis.password'),
        });
    }

    async take(channel: NotificationChannel): Promise<void> {
        const config = await this.queueConfigService.get(channel);
        const key = `${this.prefix}:rate:${channel}`;

        while (true) {
            const results = await this.redis
                .multi()
                .incr(key)
                .pexpire(key, config.duration, 'NX')
                .exec();

            const current = await this.redis.get(key);
            const count = current ? Number(current) : 0;
            if (count <= config.max) {
                return;
            }
            const ttl = await this.redis.pttl(key);
            const sleepMs = ttl > 0 ? ttl : config.duration;
            await new Promise((resolve) => setTimeout(resolve, sleepMs));
        }
    }
}
