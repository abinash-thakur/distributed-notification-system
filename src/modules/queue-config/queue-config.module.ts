import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QueueConfigEntity } from './entities/queue-config.entity';
import { QueueConfigRepository } from './queue-config.repository';
import { QueueConfigService } from './queue-config.service';
import { QueueConfigController } from './queue-config.controller';

@Module({
    imports: [TypeOrmModule.forFeature([QueueConfigEntity])],
    providers: [QueueConfigRepository, QueueConfigService],
    controllers: [QueueConfigController],
    exports: [QueueConfigService],
})
export class QueueConfigModule {}
