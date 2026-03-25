import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString } from 'class-validator';

export class CreateUserDto {
    @ApiProperty({
        example: 'abinash@example.com',
    })
    @IsEmail()
    email!: string;

    @ApiPropertyOptional({
        example: '+919876543210',
    })
    @IsOptional()
    @IsString()
    phoneNumber?: string;

    @ApiPropertyOptional({
        example: 'firebase-device-token',
    })
    @IsOptional()
    @IsString()
    pushToken?: string;
}
