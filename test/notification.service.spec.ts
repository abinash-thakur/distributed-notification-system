import { BadRequestException } from '@nestjs/common';
import {
    NotificationChannel,
    NotificationPriority,
    NotificationStatus,
} from '../src/common/enums/notification.enums';
import { NotificationService } from '../src/modules/notification/notification.service';

describe('NotificationService', () => {
    const userService = {
        getById: jest.fn(),
    };

    const preferenceService = {
        filterEnabledChannels: jest.fn(),
    };

    const queueService = {
        enqueue: jest.fn(),
    };

    const notificationRepository = {
        findByRequestIdAndChannel: jest.fn(),
        createNotification: jest.fn(),
        addDeliveryLog: jest.fn(),
    };

    const service = new NotificationService(
        userService as never,
        preferenceService as never,
        queueService as never,
        notificationRepository as never,
    );

    beforeEach(() => {
        jest.clearAllMocks();
        userService.getById.mockResolvedValue({ id: 'a-user-id' });
        queueService.enqueue.mockResolvedValue(undefined);
        notificationRepository.createNotification.mockResolvedValue({
            id: 'notification-id',
        });
        notificationRepository.addDeliveryLog.mockResolvedValue(undefined);
    });

    it('queues enabled channels and stores a pending delivery log', async () => {
        preferenceService.filterEnabledChannels.mockResolvedValue([
            NotificationChannel.EMAIL,
            NotificationChannel.SMS,
        ]);
        notificationRepository.findByRequestIdAndChannel.mockResolvedValue(null);

        const result = await service.sendNotification({
            userId: '550e8400-e29b-41d4-a716-446655440000',
            channels: [NotificationChannel.EMAIL, NotificationChannel.SMS],
            message: 'otp',
            priority: NotificationPriority.HIGH,
            requestId: 'request-1',
        });

        expect(queueService.enqueue).toHaveBeenCalledTimes(2);
        expect(notificationRepository.createNotification).toHaveBeenCalledWith(
            expect.objectContaining({
                requestId: 'request-1',
                status: NotificationStatus.PENDING,
            }),
        );
        expect(notificationRepository.addDeliveryLog).toHaveBeenCalledTimes(2);
        expect(result).toEqual({
            requestId: 'request-1',
            acceptedChannels: [NotificationChannel.EMAIL, NotificationChannel.SMS],
        });
    });

    it('skips duplicate requestId and channel pairs', async () => {
        preferenceService.filterEnabledChannels.mockResolvedValue([
            NotificationChannel.EMAIL,
        ]);
        notificationRepository.findByRequestIdAndChannel.mockResolvedValue({
            id: 'existing-notification',
        });

        const result = await service.sendNotification({
            userId: '550e8400-e29b-41d4-a716-446655440000',
            channels: [NotificationChannel.EMAIL],
            message: 'otp',
            priority: NotificationPriority.HIGH,
            requestId: 'request-1',
        });

        expect(queueService.enqueue).not.toHaveBeenCalled();
        expect(notificationRepository.createNotification).not.toHaveBeenCalled();
        expect(result.acceptedChannels).toEqual([]);
    });

    it('rejects requests when every channel is disabled', async () => {
        preferenceService.filterEnabledChannels.mockResolvedValue([]);

        await expect(
            service.sendNotification({
                userId: '550e8400-e29b-41d4-a716-446655440000',
                channels: [NotificationChannel.EMAIL],
                message: 'otp',
                priority: NotificationPriority.HIGH,
                requestId: 'request-1',
            }),
        ).rejects.toBeInstanceOf(BadRequestException);
    });
});
