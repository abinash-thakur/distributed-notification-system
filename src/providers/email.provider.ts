import { Injectable, Logger } from '@nestjs/common';
import { NotificationJobPayload } from '../common/types/notification-job.type';
import { NotificationProvider } from './interfaces/notification-provider.interface';

@Injectable()
export class EmailProvider implements NotificationProvider {
    private readonly logger = new Logger(EmailProvider.name);

    async send(payload: NotificationJobPayload): Promise<void> {
        // Simulate slower provider to let queue depth be visible in demo (1s).
        await new Promise((resolve) => setTimeout(resolve, 1000));
        this.logger.log(
            `Simulated email dispatch for user=${payload.userId} requestId=${payload.requestId}`,
        );
    }
}
