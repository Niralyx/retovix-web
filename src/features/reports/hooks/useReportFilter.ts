import { useSearchParams } from 'react-router-dom';
import { isValidIso, startOfMonth } from '@/utils/date';
import type { ReportQuery } from '../services/reports.service';
import { useReportOptions } from './useReports';

/** The days and the store, kept in the address. Starts with this month and all stores. */
export function useReportFilter() {
  const [params, setParams] = useSearchParams();
  const options = useReportOptions();
  const today = options.data?.today;
  const [from, to] = [params.get('from'), params.get('to')];
  const days = isValidIso(from) && isValidIso(to) ? { from, to } : today ? { from: startOfMonth(today), to: today } : null;
  const query: ReportQuery | null = options.data && days ? { ...days, branchId: params.get('store') ?? undefined } : null;
  /** An empty text removes it. */
  const change = (changes: Record<string, string>) => setParams((old) => {
    const next = new URLSearchParams(old);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return next;
  }, { replace: true });
  return { options, query, params, change };
}
export type ReportFilter = ReturnType<typeof useReportFilter>;
