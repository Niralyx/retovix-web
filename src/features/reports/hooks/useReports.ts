import { keepPreviousData, skipToken, useQuery } from '@tanstack/react-query';
import { reportsService, type ItemSort, type ReportQuery, type StockReportQuery } from '../services/reports.service';

// Bills are made all the time, so a report that is opened again is asked for again.
const fresh = { staleTime: 0, placeholderData: keepPreviousData };

export const useReportOptions = () => useQuery({ queryKey: ['reports', 'options'], queryFn: ({ signal }) => reportsService.options(signal) });

/** Null: the days are not known yet. */
export const useSalesReport = (query: ReportQuery | null) => useQuery({ queryKey: ['reports', 'sales', query], queryFn: query ? ({ signal }) => reportsService.sales(query, signal) : skipToken, ...fresh });

export const useItemReport = (query: ReportQuery | null, sort: ItemSort) => useQuery({ queryKey: ['reports', 'items', query, sort], queryFn: query ? ({ signal }) => reportsService.items({ ...query, sort }, signal) : skipToken, ...fresh });

export const useProfitReport = (query: ReportQuery | null) => useQuery({ queryKey: ['reports', 'profit', query], queryFn: query ? ({ signal }) => reportsService.profit(query, signal) : skipToken, ...fresh });

export const useCashierReport = (query: ReportQuery | null) => useQuery({ queryKey: ['reports', 'cashiers', query], queryFn: query ? ({ signal }) => reportsService.cashiers(query, signal) : skipToken, ...fresh });

export const useStockReport = (query: StockReportQuery | null) => useQuery({ queryKey: ['reports', 'stock', query], queryFn: query ? ({ signal }) => reportsService.stock(query, signal) : skipToken, ...fresh });

export const useTaxReport = (query: ReportQuery | null) => useQuery({ queryKey: ['reports', 'tax', query], queryFn: query ? ({ signal }) => reportsService.tax(query, signal) : skipToken, ...fresh });
