import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from '../user/user.module';
import { PreferenceController } from './preference.controller';
import { PreferenceEntity } from './entities/preference.entity';
import { PreferenceService } from './preference.service';

@Module({
    imports: [TypeOrmModule.forFeature([PreferenceEntity]), UserModule],
    controllers: [PreferenceController],
    providers: [PreferenceService],
    exports: [PreferenceService],
})
export class PreferenceModule {}
