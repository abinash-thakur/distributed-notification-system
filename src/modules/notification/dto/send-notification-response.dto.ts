import { ApiProperty } from '@nestjs/swagger';
import { NotificationChannel } from '../../../common/enums/notification.enums';

export class SendNotificationResponseDto {
    @ApiProperty({
        example: 'otp-2026-03-24-001',
    })
    requestId!: string;

    @ApiProperty({
        enum: NotificationChannel,
        isArray: true,
        example: ['EMAIL', 'SMS'],
    })
    acceptedChannels!: NotificationChannel[];
}
