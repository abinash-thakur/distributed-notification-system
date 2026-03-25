import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import appConfig from './config/app.config';
import { NotificationModule } from './modules/notification/notification.module';
import { PreferenceModule } from './modules/preference/preference.module';
import { UserModule } from './modules/user/user.module';
import { QueueModule } from './queues/queue.module';
import { LoadTestModule } from './modules/loadtest/loadtest.module';
import { QueueConfigModule } from './modules/queue-config/queue-config.module';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            load: [appConfig],
            envFilePath: '.env',
        }),
        TypeOrmModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => ({
                type: 'postgres',
                host: configService.get<string>('database.host'),
                port: configService.get<number>('database.port'),
                username: configService.get<string>('database.username'),
                password: configService.get<string>('database.password'),
                database: configService.get<string>('database.name'),
                autoLoadEntities: true,
                synchronize: true,
            }),
        }),
        BullModule.forRootAsync({
            inject: [ConfigService],
            useFactory: (configService: ConfigService) => ({
                connection: {
                    host: configService.get<string>('redis.host'),
                    port: configService.get<number>('redis.port'),
                    password: configService.get<string>('redis.password'),
                },
                prefix: configService.get<string>('queue.prefix'),
            }),
        }),
        UserModule,
        PreferenceModule,
        QueueModule,
        NotificationModule,
        LoadTestModule,
        QueueConfigModule,
    ],
})
export class AppModule {}
