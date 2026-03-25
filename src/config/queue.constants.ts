import {
    NotificationChannel,
    NotificationPriority,
} from '../common/enums/notification.enums';

export const DLQ_QUEUE = 'dead-letter-queue';

export const CHANNEL_QUEUE_MAP: Record<NotificationChannel, string> = {
    [NotificationChannel.EMAIL]: 'email-queue',
    [NotificationChannel.SMS]: 'sms-queue',
    [NotificationChannel.PUSH]: 'push-queue',
};

export const PRIORITY_SCORE: Record<NotificationPriority, number> = {
    [NotificationPriority.HIGH]: 1,
    [NotificationPriority.MEDIUM]: 5,
    [NotificationPriority.LOW]: 10,
};

export const DEFAULT_JOB_ATTEMPTS = 5;
export const DEFAULT_JOB_BACKOFF_DELAY = 1_000;
