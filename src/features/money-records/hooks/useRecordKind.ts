import { createContext, use } from 'react';
import type { RecordKind } from '../data/kinds';

export const RecordKindContext = createContext<RecordKind | null>(null);

/** Expenses or income: what the open page is about. */
export function useRecordKind() {
  const kind = use(RecordKindContext);
  if (!kind) throw new Error('Wrap the page in RecordKindContext');
  return kind;
}
