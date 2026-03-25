import {
    OnGatewayConnection,
    OnGatewayInit,
    WebSocketGateway,
    WebSocketServer,
} from '@nestjs/websockets';
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { QueueService } from './queue.service';
import { QueueMetricsResponseDto } from './dto/queue-metrics.dto';

@Injectable()
@WebSocketGateway({
    cors: true,
})
export class QueueGateway implements OnGatewayInit, OnGatewayConnection, OnModuleDestroy {
    private readonly logger = new Logger(QueueGateway.name);

    @WebSocketServer()
    server!: Server;

    private timer?: NodeJS.Timeout;

    constructor(private readonly queueService: QueueService) {}

    async handleConnection(client: Socket) {
        try {
            const metrics = await this.queueService.getMetrics();
            client.emit('queue_metrics', metrics);
        } catch (err) {
            this.logger.error('Failed to send initial queue metrics', err as Error);
        }
    }

    afterInit() {
        this.timer = setInterval(async () => {
            try {
                const metrics = await this.queueService.getMetrics();
                this.server.emit('queue_metrics', metrics as QueueMetricsResponseDto);
            } catch (err) {
                this.logger.error('Failed to broadcast queue metrics', err as Error);
            }
        }, 3000);
    }

    onModuleDestroy() {
        if (this.timer) {
            clearInterval(this.timer);
        }
    }
}
