import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationChannel } from '../../common/enums/notification.enums';
import { QueueConfigEntity } from './entities/queue-config.entity';

@Injectable()
export class QueueConfigRepository {
    constructor(
        @InjectRepository(QueueConfigEntity)
        private readonly repo: Repository<QueueConfigEntity>,
    ) {}

    async upsertConfig(input: {
        channel: NotificationChannel;
        max: number;
        duration: number;
    }): Promise<QueueConfigEntity> {
        const existing = await this.repo.findOne({ where: { channel: input.channel } });
        if (existing) {
            existing.max = input.max;
            existing.duration = input.duration;
            return this.repo.save(existing);
        }
        const created = this.repo.create(input);
        return this.repo.save(created);
    }

    async findAll(): Promise<QueueConfigEntity[]> {
        return this.repo.find({ order: { channel: 'ASC' } });
    }

    async findByChannel(channel: NotificationChannel): Promise<QueueConfigEntity | null> {
        return this.repo.findOne({ where: { channel } });
    }
}
