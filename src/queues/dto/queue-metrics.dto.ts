import { ApiProperty } from '@nestjs/swagger';

export class QueueCountsDto {
    @ApiProperty()
    name!: string;

    @ApiProperty()
    waiting!: number;

    @ApiProperty()
    active!: number;

    @ApiProperty()
    delayed!: number;

    @ApiProperty()
    failed!: number;

    @ApiProperty()
    completed!: number;

    @ApiProperty()
    paused!: number;

    @ApiProperty({ description: 'waiting + delayed' })
    queued!: number;

    @ApiProperty({ description: 'waiting + active + delayed' })
    inFlight!: number;
}

export class QueueMetricsResponseDto {
    @ApiProperty({ type: [QueueCountsDto] })
    queues!: QueueCountsDto[];

    @ApiProperty()
    totals!: {
        waiting: number;
        active: number;
        delayed: number;
        failed: number;
        completed: number;
        paused: number;
        queued: number;
        inFlight: number;
    };
}
