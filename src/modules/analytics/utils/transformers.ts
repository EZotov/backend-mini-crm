import type {Deal} from '~/modules/deal/entities/deal.entity';
import {getFullName} from '~/utils/helpers';

type DealReportItem = {
    title: string;
    budget: number;
    slaDeadline: string;
    isSlaViolated: boolean;
    createdAt: string;
    updatedAt: string;
    manager: string;
    createdBy: string;
    customer: string;
};

export const dealsToReport = (deals: Deal[]): DealReportItem[] => {
    return deals.map((deal) => ({
        title: deal.title,
        budget: deal.budget,
        isSlaViolated: deal.isSlaViolated,
        slaDeadline: deal.slaDeadline.toLocaleString('ru-RU'),
        createdAt: deal.createdAt.toLocaleString('ru-RU'),
        updatedAt: deal.updatedAt.toLocaleString('ru-RU'),
        manager: getFullName(deal.manager),
        createdBy: getFullName(deal.createdBy),
        customer: getFullName(deal.customer),
    }));
};
