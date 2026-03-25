import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    NotificationChannel,
    NotificationPriority,
    NotificationStatus,
} from '../../../common/enums/notification.enums';

export class NotificationResponseDto {
    @ApiProperty({
        format: 'uuid',
    })
    id!: string;

    @ApiProperty()
    requestId!: string;

    @ApiProperty({
        format: 'uuid',
    })
    userId!: string;

    @ApiProperty({
        enum: NotificationChannel,
    })
    channel!: NotificationChannel;

    @ApiProperty({
        enum: NotificationStatus,
    })
    status!: NotificationStatus;

    @ApiProperty({
        enum: NotificationPriority,
    })
    priority!: NotificationPriority;

    @ApiProperty({
        type: Object,
    })
    payload!: Record<string, unknown>;

    @ApiProperty()
    createdAt!: Date;

    @ApiProperty()
    updatedAt!: Date;

    @ApiPropertyOptional({
        nullable: true,
    })
    deletedAt!: Date | null;

    @ApiPropertyOptional()
    attempts?: number;

    @ApiPropertyOptional()
    lastError?: string | null;
}
