import { ApiProperty } from '@nestjs/swagger';
import {
    ArrayMaxSize,
    ArrayMinSize,
    IsArray,
    IsInt,
    IsOptional,
    IsUUID,
    Max,
    Min,
} from 'class-validator';

export class EnqueueLoadDto {
    @ApiProperty({ example: 20000, minimum: 1, maximum: 200000 })
    @IsInt()
    @Min(1)
    @Max(200_000)
    count!: number;

    @ApiProperty({
        example: '550e8400-e29b-41d4-a716-446655440000',
        required: false,
    })
    @IsUUID()
    @IsOptional()
    userId?: string;

    @ApiProperty({
        description: 'Optional list of user IDs to round-robin jobs across',
        required: false,
        isArray: true,
        example: [
            '550e8400-e29b-41d4-a716-446655440000',
            '550e8400-e29b-41d4-a716-446655440001',
        ],
    })
    @IsArray()
    @IsUUID('4', { each: true })
    @ArrayMinSize(1)
    @ArrayMaxSize(50)
    @IsOptional()
    userIds?: string[];

    @ApiProperty({
        example: 10000,
        minimum: 0,
        maximum: 200000,
        required: false,
        description: 'Number of EMAIL jobs to enqueue. If any channel counts are provided, count is ignored.',
    })
    @IsInt()
    @Min(0)
    @Max(200_000)
    @IsOptional()
    emailCount?: number;

    @ApiProperty({
        example: 5000,
        minimum: 0,
        maximum: 200000,
        required: false,
        description: 'Number of SMS jobs to enqueue when splitting load.',
    })
    @IsInt()
    @Min(0)
    @Max(200_000)
    @IsOptional()
    smsCount?: number;

    @ApiProperty({
        example: 5000,
        minimum: 0,
        maximum: 200000,
        required: false,
        description: 'Number of PUSH jobs to enqueue when splitting load.',
    })
    @IsInt()
    @Min(0)
    @Max(200_000)
    @IsOptional()
    pushCount?: number;

    @ApiProperty({
        example: 100,
        minimum: 0,
        maximum: 5000,
        required: false,
        description: 'Optional dead-letter samples to add alongside the burst.',
    })
    @IsInt()
    @Min(0)
    @Max(5_000)
    @IsOptional()
    dlqCount?: number;
}
