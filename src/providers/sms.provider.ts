import { Injectable, Logger } from '@nestjs/common';
import { NotificationJobPayload } from '../common/types/notification-job.type';
import { NotificationProvider } from './interfaces/notification-provider.interface';

@Injectable()
export class SmsProvider implements NotificationProvider {
    private readonly logger = new Logger(SmsProvider.name);

    async send(payload: NotificationJobPayload): Promise<void> {
        await new Promise((resolve) => setTimeout(resolve, 800));
        this.logger.log(
            `Simulated SMS dispatch for user=${payload.userId} requestId=${payload.requestId}`,
        );
    }
}
