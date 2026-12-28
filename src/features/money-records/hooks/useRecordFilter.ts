import { useListAddress } from '@/hooks/useListAddress';
import type { RecordsQuery, RecordStatus } from '../services/money-records.service';
import { STATUSES } from '../utils/record-text';

const isStatus = (value: string): value is RecordStatus => value in STATUSES;

/** What the list is limited to. */
export function useRecordFilter() {
  const { search, page, days, valueOf, ...list } = useListAddress(['category', 'status', 'store']);
  const [categoryId, status, branchId] = [valueOf('category'), valueOf('status'), valueOf('store')];
  const query: RecordsQuery = { search, page, ...days, ...(categoryId && { categoryId }), ...(branchId && { branchId }), ...(isStatus(status) && { status }) };
  return {
    ...list, query,
    /** How many filters are set. The days are one. */
    count: [days, categoryId, branchId, query.status].filter(Boolean).length,
  };
}
export type RecordFilterState = ReturnType<typeof useRecordFilter>;
