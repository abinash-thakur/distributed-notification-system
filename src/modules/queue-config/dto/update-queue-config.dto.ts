import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, Min } from 'class-validator';
import { NotificationChannel } from '../../../common/enums/notification.enums';

export class UpdateQueueConfigDto {
    @ApiProperty({ enum: NotificationChannel })
    @IsEnum(NotificationChannel)
    channel!: NotificationChannel;

    @ApiProperty({ example: 100, description: 'Max jobs per window' })
    @IsInt()
    @Min(1)
    max!: number;

    @ApiProperty({ example: 60000, description: 'Window duration in ms' })
    @IsInt()
    @Min(1)
    duration!: number;
}
