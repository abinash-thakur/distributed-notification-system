import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpsertPreferenceDto {
    @ApiProperty({
        example: true,
    })
    @IsBoolean()
    emailEnabled!: boolean;

    @ApiProperty({
        example: true,
    })
    @IsBoolean()
    smsEnabled!: boolean;

    @ApiProperty({
        example: false,
    })
    @IsBoolean()
    pushEnabled!: boolean;
}
