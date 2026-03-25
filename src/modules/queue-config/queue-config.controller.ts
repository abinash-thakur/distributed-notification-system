import { Body, Controller, Get, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UpdateQueueConfigDto } from './dto/update-queue-config.dto';
import { QueueConfigService } from './queue-config.service';
import { QueueConfigEntity } from './entities/queue-config.entity';

@ApiTags('queue-config')
@Controller('queue-config')
export class QueueConfigController {
    constructor(private readonly service: QueueConfigService) {}

    @Get()
    @ApiOperation({ summary: 'List queue rate-limit configs' })
    @ApiOkResponse({ type: QueueConfigEntity, isArray: true })
    async list(): Promise<QueueConfigEntity[]> {
        return this.service.getAll();
    }

    @Put()
    @ApiOperation({ summary: 'Upsert a queue rate-limit config' })
    async upsert(@Body() dto: UpdateQueueConfigDto): Promise<QueueConfigEntity> {
        return this.service.upsert(dto);
    }
}
