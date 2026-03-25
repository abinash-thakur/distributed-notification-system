import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationChannel } from '../../common/enums/notification.enums';
import { UserService } from '../user/user.service';
import { UpsertPreferenceDto } from './dto/upsert-preference.dto';
import { PreferenceEntity } from './entities/preference.entity';

@Injectable()
export class PreferenceService {
    constructor(
        @InjectRepository(PreferenceEntity)
        private readonly preferenceRepository: Repository<PreferenceEntity>,
        private readonly userService: UserService,
    ) {}

    async getByUserId(userId: string): Promise<PreferenceEntity> {
        await this.userService.getById(userId);
        const preference = await this.preferenceRepository.findOne({
            where: { userId },
        });

        if (!preference) {
            throw new NotFoundException(`Preference for user ${userId} not found`);
        }

        return preference;
    }

    async upsert(
        userId: string,
        dto: UpsertPreferenceDto,
    ): Promise<PreferenceEntity> {
        await this.userService.getById(userId);

        const existingPreference = await this.preferenceRepository.findOne({
            where: { userId },
        });

        if (existingPreference) {
            existingPreference.emailEnabled = dto.emailEnabled;
            existingPreference.smsEnabled = dto.smsEnabled;
            existingPreference.pushEnabled = dto.pushEnabled;
            return this.preferenceRepository.save(existingPreference);
        }

        const preference = this.preferenceRepository.create({
            userId,
            emailEnabled: dto.emailEnabled,
            smsEnabled: dto.smsEnabled,
            pushEnabled: dto.pushEnabled,
        });

        return this.preferenceRepository.save(preference);
    }

    async filterEnabledChannels(
        userId: string,
        channels: NotificationChannel[],
    ): Promise<NotificationChannel[]> {
        const preference = await this.preferenceRepository.findOne({
            where: { userId },
        });

        if (!preference) {
            return channels;
        }

        return channels.filter((channel) => {
            switch (channel) {
                case NotificationChannel.EMAIL:
                    return preference.emailEnabled;
                case NotificationChannel.SMS:
                    return preference.smsEnabled;
                case NotificationChannel.PUSH:
                    return preference.pushEnabled;
            }
        });
    }
}
