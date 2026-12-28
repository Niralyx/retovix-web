import { useListAddress } from '@/hooks/useListAddress';
import type { TransferKind, TransfersQuery } from '../services/money-transfers.service';
import { KINDS } from '../utils/transfer-text';

const isKind = (value: string): value is TransferKind => value in KINDS;

/** What the list is limited to. */
export function useTransferFilter() {
  const { search, page, days, valueOf, ...list } = useListAddress(['kind', 'account']);
  const [kind, accountId] = [valueOf('kind'), valueOf('account')];
  const query: TransfersQuery = { search, page, ...days, ...(accountId && { accountId }), ...(isKind(kind) && { kind }) };
  return {
    ...list, query,
    /** How many filters are set. The days are one. */
    count: [days, accountId, query.kind].filter(Boolean).length,
  };
}
export type TransferFilterState = ReturnType<typeof useTransferFilter>;
