import type { ReceiptSettings } from '../types/organization.types';
import { useCurrentOrganization } from './useCurrentOrganization';

export const LAST_LINE = 'Thank you. Please visit again.';
/** What a printer can fill of its paper. */
export const PAPER_WIDTH: Record<ReceiptSettings['paper'], string> = { 58: 'w-[48mm]', 80: 'w-[72mm]' };

/** How the open business prints its bills, returns and closings. */
export function useReceipt() {
  const { paper, lastLine } = useCurrentOrganization()?.receipt ?? { paper: 80, lastLine: LAST_LINE };
  return { width: PAPER_WIDTH[paper], lastLine };
}
