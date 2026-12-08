import {Controller, Get, Res} from '@nestjs/common';
import {ApiOperation, ApiTags} from '@nestjs/swagger';
import type {Response} from 'express';

import {ResponseDto} from '@dto/api.dto';

import {AnalyticsService} from './analytics.service';

@ApiTags('Аналитика и отчёты')
@Controller('analytics')
export class AnalyticsController {
    constructor(private readonly analyticsService: AnalyticsService) {}

    @ApiOperation({summary: 'Получить сводку аналитики'})
    @Get('summary')
    getSummary(): ResponseDto<string> {
        return new ResponseDto({
            data: 'Not implemented',
        });
    }

    @ApiOperation({summary: 'Экспортировать данные закрытых сделок за 2 месяца'})
    @Get('closed-deals/export')
    async downloadClosedDealsReport(@Res() res: Response): Promise<void> {
        return this.analyticsService.getClosedDealsCsvStream(res);
    }
}
