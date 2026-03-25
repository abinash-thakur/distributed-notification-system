import {
    Body,
    Controller,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    Query,
    ParseUUIDPipe,
    Post,
} from '@nestjs/common';
import {
    ApiAcceptedResponse,
    ApiOkResponse,
    ApiBody,
    ApiOperation,
    ApiTags,
} from '@nestjs/swagger';
import { NotificationChannel, NotificationStatus } from '../../common/enums/notification.enums';
import { NotificationResponseDto } from './dto/notification-response.dto';
import { SendNotificationResponseDto } from './dto/send-notification-response.dto';
import { SendNotificationDto } from './dto/send-notification.dto';
import { NotificationService } from './notification.service';

@ApiTags('notifications')
@Controller('notifications')
export class NotificationController {
    constructor(private readonly notificationService: NotificationService) {}

    @Post()
    @HttpCode(HttpStatus.ACCEPTED)
    @ApiOperation({
        summary: 'Queue a notification request',
        description:
            'Accepts a notification request, filters channels using user preferences, stores records, and enqueues delivery jobs.',
    })
    @ApiBody({ type: SendNotificationDto })
    @ApiAcceptedResponse({ type: SendNotificationResponseDto })
    async create(
        @Body() dto: SendNotificationDto,
    ): Promise<SendNotificationResponseDto> {
        return this.notificationService.sendNotification(dto);
    }

    @Get('request/:requestId')
    @ApiOperation({
        summary: 'Get notifications by request id',
    })
    @ApiOkResponse({ type: NotificationResponseDto, isArray: true })
    async getByRequestId(
        @Param('requestId') requestId: string,
    ): Promise<NotificationResponseDto[]> {
        return this.notificationService.getByRequestId(requestId);
    }

    @Get('user/:userId')
    @ApiOperation({
        summary: 'Get notifications for a user',
    })
    @ApiOkResponse({ type: NotificationResponseDto, isArray: true })
    async getByUserId(
        @Param('userId', new ParseUUIDPipe()) userId: string,
    ): Promise<NotificationResponseDto[]> {
        return this.notificationService.getByUserId(userId);
    }

    @Get()
    @ApiOperation({
        summary: 'Get paged notifications with optional filters',
    })
    @ApiOkResponse({ type: NotificationResponseDto, isArray: true })
    async getPaged(
        @Query('page') page?: number,
        @Query('pageSize') pageSize?: number,
        @Query('channel') channel?: NotificationChannel,
        @Query('status') status?: NotificationStatus,
        @Query('userId') userId?: string,
        @Query('requestId') requestId?: string,
    ) {
        const parsedPage = page ? Number(page) : 1;
        const parsedSize = pageSize ? Number(pageSize) : 20;
        const { data, total } = await this.notificationService.getPaged({
            page: parsedPage,
            pageSize: parsedSize,
            channel,
            status,
            userId,
            requestId,
        });
        return { data, total, page: parsedPage, pageSize: parsedSize };
    }

    @Get('summary')
    @ApiOperation({
        summary: 'Get aggregate notification counts across all users',
    })
    async getSummary() {
        return this.notificationService.getSummary();
    }
}
