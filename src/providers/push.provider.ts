import { Injectable, Logger } from '@nestjs/common';
import { NotificationJobPayload } from '../common/types/notification-job.type';
import { NotificationProvider } from './interfaces/notification-provider.interface';

@Injectable()
export class PushProvider implements NotificationProvider {
    private readonly logger = new Logger(PushProvider.name);

    async send(payload: NotificationJobPayload): Promise<void> {
        await new Promise((resolve) => setTimeout(resolve, 600));
        this.logger.log(
            `Simulated push dispatch for user=${payload.userId} requestId=${payload.requestId}`,
        );
    }
}
