import { generatePath } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { METHOD_LABELS } from '@/features/sales';
import type { FlowLine, StatementLine } from '../services/account-reports.service';

/** What a line of the statement is. One that was reversed keeps its first text. */
export function lineText({ source, method, text, other, isBack, moneyIn }: StatementLine) {
  const received = isBack ? moneyIn === 0 : moneyIn > 0;
  switch (source) {
    case 'bills': return `${method ? `${METHOD_LABELS[method]} ` : ''}sales of the day`;
    case 'returns': return `${method ? `${METHOD_LABELS[method]} ` : ''}refunds of the day`;
    case 'closings': return received ? 'Too much cash at closing' : 'Cash missing at closing';
    case 'transfers': return other ? `${received ? 'From' : 'To'} ${other}` : received ? 'Owner put in' : 'Owner took out';
    default: return text;
  }
}

/** Number of the line, and what was written on a transfer. */
export const lineNote = ({ source, number, text }: StatementLine) => [number, source === 'transfers' && text].filter(Boolean).join(' · ');

/** The page that shows more. Null: there is none. */
export function lineLink({ source, method, recordId, date }: StatementLine) {
  const sales = new URLSearchParams({ from: date, to: date, ...(method && { paid: method }) }).toString();
  switch (source) {
    case 'bills': return `${ROUTES.invoices}?${sales}`;
    case 'returns': return `${ROUTES.returns}?${sales}`;
    case 'expenses': return recordId && generatePath(ROUTES.expense, { recordId });
    case 'income': return recordId && generatePath(ROUTES.incomeOne, { recordId });
    case 'transfers': return recordId && generatePath(ROUTES.transfer, { transferId: recordId });
    case 'closings': return null;
  }
}

export function flowText({ group, method, name }: FlowLine, side: 'in' | 'out') {
  const by = method ? `, ${METHOD_LABELS[method]}` : '';
  switch (group) {
    case 'sales': return `Sales${by}`;
    case 'refunds': return `Refunds${by}`;
    case 'owner': return side === 'in' ? 'Owner put in' : 'Owner took out';
    case 'cash_difference': return side === 'in' ? 'Too much cash at closings' : 'Cash missing at closings';
    case 'new_accounts': return 'Start balance of new accounts';
    default: return name;
  }
}
