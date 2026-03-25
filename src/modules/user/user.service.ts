import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dto/create-user.dto';
import { UserEntity } from './entities/user.entity';

@Injectable()
export class UserService {
    constructor(
        @InjectRepository(UserEntity)
        private readonly userRepository: Repository<UserEntity>,
    ) {}

    async create(dto: CreateUserDto): Promise<UserEntity> {
        const existingUser = await this.userRepository.findOne({
            where: {
                email: dto.email,
            },
        });

        if (existingUser) {
            throw new ConflictException(`User with email ${dto.email} already exists`);
        }

        const user = this.userRepository.create({
            email: dto.email,
            phoneNumber: dto.phoneNumber,
            pushToken: dto.pushToken,
        });

        return this.userRepository.save(user);
    }

    async getById(userId: string): Promise<UserEntity> {
        const user = await this.userRepository.findOne({ where: { id: userId } });
        if (!user) {
            throw new NotFoundException(`User ${userId} not found`);
        }

        return user;
    }
}
