import { NotificationJobPayload } from '../../common/types/notification-job.type';

export interface NotificationProvider {
    send(payload: NotificationJobPayload): Promise<void>;
}
