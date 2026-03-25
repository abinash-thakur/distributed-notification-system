import {
        ArrayMinSize,
        ArrayUnique,
        IsArray,
        IsEnum,
        IsNotEmpty,
        IsString,
        IsUUID,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import {
        NotificationChannel,
        NotificationPriority,
} from '../../../common/enums/notification.enums';

export class SendNotificationDto {
        @ApiProperty({
                format: 'uuid',
                example: '550e8400-e29b-41d4-a716-446655440000',
        })
        @IsUUID()
        userId!: string;

        @ApiProperty({
                enum: NotificationChannel,
                isArray: true,
                example: ['EMAIL', 'SMS'],
        })
        @IsArray()
        @ArrayMinSize(1)
        @ArrayUnique()
        @IsEnum(NotificationChannel, { each: true })
        channels!: NotificationChannel[];

        @ApiProperty({
                example: 'Your OTP is 123456',
        })
        @IsString()
        @IsNotEmpty()
        message!: string;

        @ApiProperty({
                enum: NotificationPriority,
                example: NotificationPriority.HIGH,
        })
        @IsEnum(NotificationPriority)
        priority!: NotificationPriority;

        @ApiProperty({
                example: 'otp-2026-03-24-001',
        })
        @IsString()
        @IsNotEmpty()
        requestId!: string;
}
