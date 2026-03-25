import {
        NotificationChannel,
        NotificationPriority,
} from '../enums/notification.enums';

export interface NotificationJobPayload {
        requestId: string;
        userId: string;
        channel: NotificationChannel;
        message: string;
        priority: NotificationPriority;
        payload?: Record<string, unknown>;
}
