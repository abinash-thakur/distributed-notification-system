import { Module } from '@nestjs/common';
import { QueueModule } from '../../queues/queue.module';
import { NotificationModule } from '../notification/notification.module';
import { LoadTestController } from './loadtest.controller';

@Module({
    imports: [QueueModule, NotificationModule],
    controllers: [LoadTestController],
})
export class LoadTestModule {}
