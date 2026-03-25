import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';

export class EnqueueDlqDto {
    @ApiProperty({ example: 50, minimum: 1, maximum: 500 })
    @IsInt()
    @Min(1)
    @Max(500)
    count!: number;
}
