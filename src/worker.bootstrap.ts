import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrapWorkers(): Promise<void> {
    await NestFactory.createApplicationContext(AppModule);
}

void bootstrapWorkers();
