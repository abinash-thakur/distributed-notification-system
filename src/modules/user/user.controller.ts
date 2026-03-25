import {
    Body,
    Controller,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    ParseUUIDPipe,
    Post,
} from '@nestjs/common';
import {
    ApiCreatedResponse,
    ApiOkResponse,
    ApiOperation,
    ApiTags,
} from '@nestjs/swagger';
import { CreateUserDto } from './dto/create-user.dto';
import { UserResponseDto } from './dto/user-response.dto';
import { UserService } from './user.service';

@ApiTags('users')
@Controller('users')
export class UserController {
    constructor(private readonly userService: UserService) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({
        summary: 'Create a user',
        description:
            'Creates a user record that can later receive notifications through email, SMS, and push channels.',
    })
    @ApiCreatedResponse({ type: UserResponseDto })
    async create(@Body() dto: CreateUserDto): Promise<UserResponseDto> {
        return this.userService.create(dto);
    }

    @Get(':id')
    @ApiOperation({
        summary: 'Get a user by id',
    })
    @ApiOkResponse({ type: UserResponseDto })
    async getById(
        @Param('id', new ParseUUIDPipe()) id: string,
    ): Promise<UserResponseDto> {
        return this.userService.getById(id);
    }
}
