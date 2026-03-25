import { Body, Controller, Get, Param, ParseUUIDPipe, Put } from '@nestjs/common';
import {
    ApiOkResponse,
    ApiOperation,
    ApiTags,
} from '@nestjs/swagger';
import { PreferenceResponseDto } from './dto/preference-response.dto';
import { UpsertPreferenceDto } from './dto/upsert-preference.dto';
import { PreferenceService } from './preference.service';

@ApiTags('preferences')
@Controller('preferences')
export class PreferenceController {
    constructor(private readonly preferenceService: PreferenceService) {}

    @Get(':userId')
    @ApiOperation({
        summary: 'Get user preferences',
    })
    @ApiOkResponse({ type: PreferenceResponseDto })
    async getByUserId(
        @Param('userId', new ParseUUIDPipe()) userId: string,
    ): Promise<PreferenceResponseDto> {
        return this.preferenceService.getByUserId(userId);
    }

    @Put(':userId')
    @ApiOperation({
        summary: 'Create or update user preferences',
    })
    @ApiOkResponse({ type: PreferenceResponseDto })
    async upsert(
        @Param('userId', new ParseUUIDPipe()) userId: string,
        @Body() dto: UpsertPreferenceDto,
    ): Promise<PreferenceResponseDto> {
        return this.preferenceService.upsert(userId, dto);
    }
}
