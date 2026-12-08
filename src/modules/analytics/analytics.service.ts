import {format} from '@fast-csv/format';
import {HttpStatus, Injectable} from '@nestjs/common';
import {InjectRepository} from '@nestjs/typeorm';
import type {Response} from 'express';
import {Readable} from 'stream';
import {pipeline} from 'stream/promises';
import {Raw, Repository} from 'typeorm';

import {DEFAULT_ORDER} from '@consts/index';
import {ResponseDto} from '@dto/api.dto';

import {Deal} from '../deal/entities/deal.entity';
import {dealsToReport} from './utils/transformers';

@Injectable()
export class AnalyticsService {
    constructor(@InjectRepository(Deal) private readonly dealRepository: Repository<Deal>) {}

    async getClosedDealsCsvStream(res: Response): Promise<void> {
        const sourceDeals = await this.getClosedDealsData();

        if (!sourceDeals.length) {
            res.status(HttpStatus.OK).json(
                new ResponseDto({
                    data: 'Данные для экспорта отсутствуют',
                }),
            );

            return;
        }

        const report = dealsToReport(sourceDeals);

        const rows = report.map((item) => ({
            Название: item.title,
            Бюджет: item.budget,
            'Нарушен SLA': item.isSlaViolated ? 'Да' : 'Нет',
            'Дедлайн SLA': item.slaDeadline,
            Создана: item.createdAt,
            Обновлена: item.updatedAt,
            Менеджер: item.manager,
            Автор: item.createdBy,
            Клиент: item.customer,
        }));

        res.set({
            'Content-Type': 'text/csv; charset=utf-8',
            'Content-Disposition': 'attachment; filename="closed-deals-report-for-2-months.csv"',
        });

        const sourceStream = Readable.from(rows);
        const csvStream = format({headers: true, delimiter: ';', writeBOM: true});

        await pipeline(sourceStream, csvStream, res);
    }

    private async getClosedDealsData(): Promise<Deal[]> {
        const deals = await this.dealRepository.find({
            order: DEFAULT_ORDER,
            relations: {
                customer: true,
                manager: true,
                createdBy: true,
            },
            where: {
                status: 'CLOSE',
                updatedAt: Raw((alias) => `${alias} >= NOW() - INTERVAL '2 months'`),
            },
        });

        return deals;
    }
}
