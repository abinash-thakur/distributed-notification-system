import { NotificationChannel } from '../src/common/enums/notification.enums';
import { PreferenceService } from '../src/modules/preference/preference.service';

describe('PreferenceService', () => {
    const preferenceRepository = {
        findOne: jest.fn(),
    };
    const userService = {
        getById: jest.fn(),
    };

    const service = new PreferenceService(
        preferenceRepository as never,
        userService as never,
    );

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('returns all channels when no preference row exists', async () => {
        preferenceRepository.findOne.mockResolvedValue(null);

        await expect(
            service.filterEnabledChannels('user-1', [
                NotificationChannel.EMAIL,
                NotificationChannel.SMS,
            ]),
        ).resolves.toEqual([NotificationChannel.EMAIL, NotificationChannel.SMS]);
    });

    it('filters disabled channels from a stored preference', async () => {
        preferenceRepository.findOne.mockResolvedValue({
            emailEnabled: true,
            smsEnabled: false,
            pushEnabled: true,
        });

        await expect(
            service.filterEnabledChannels('user-1', [
                NotificationChannel.EMAIL,
                NotificationChannel.SMS,
                NotificationChannel.PUSH,
            ]),
        ).resolves.toEqual([NotificationChannel.EMAIL, NotificationChannel.PUSH]);
    });
});
