import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PreferenceResponseDto {
    @ApiProperty({
        format: 'uuid',
    })
    id!: string;

    @ApiProperty({
        format: 'uuid',
    })
    userId!: string;

    @ApiProperty()
    emailEnabled!: boolean;

    @ApiProperty()
    smsEnabled!: boolean;

    @ApiProperty()
    pushEnabled!: boolean;

    @ApiProperty()
    createdAt!: Date;

    @ApiProperty()
    updatedAt!: Date;

    @ApiPropertyOptional({
        nullable: true,
    })
    deletedAt!: Date | null;
}
