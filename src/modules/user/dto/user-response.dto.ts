import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UserResponseDto {
    @ApiProperty({
        format: 'uuid',
    })
    id!: string;

    @ApiProperty({
        example: 'abinash@example.com',
    })
    email!: string;

    @ApiPropertyOptional({
        example: '+919876543210',
        nullable: true,
    })
    phoneNumber?: string | null;

    @ApiPropertyOptional({
        example: 'firebase-device-token',
        nullable: true,
    })
    pushToken?: string | null;

    @ApiProperty()
    createdAt!: Date;

    @ApiProperty()
    updatedAt!: Date;

    @ApiPropertyOptional({
        nullable: true,
    })
    deletedAt!: Date | null;
}
