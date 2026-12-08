import {Module} from '@nestjs/common';
import {TypeOrmModule} from '@nestjs/typeorm';

import {Deal} from '../deal/entities/deal.entity';
import {AnalyticsController} from './analytics.controller';
import {AnalyticsService} from './analytics.service';

@Module({
    imports: [TypeOrmModule.forFeature([Deal])],
    providers: [AnalyticsService],
    controllers: [AnalyticsController],
})
export class AnalyticsModule {}
