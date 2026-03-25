import { Controller, Get, Post, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { NotificationChannel } from '../common/enums/notification.enums';
import { QueueMetricsResponseDto } from './dto/queue-metrics.dto';
import { QueueService } from './queue.service';

@ApiTags('queues')
@Controller('queues')
export class QueueController {
    constructor(private readonly queueService: QueueService) {}

    @Get('metrics')
    @ApiOperation({ summary: 'Get queue depth and in-flight counts' })
    @ApiOkResponse({ type: QueueMetricsResponseDto })
    async getMetrics(): Promise<QueueMetricsResponseDto> {
        return this.queueService.getMetrics();
    }

    @Post('dlq/requeue')
    @ApiOperation({ summary: 'Requeue a DLQ job by requestId and channel' })
    async requeueDlq(
        @Query('requestId') requestId: string,
        @Query('channel') channel: NotificationChannel,
    ) {
        await this.queueService.requeueFromDlq(requestId, channel);
        return { requeued: true };
    }
}
