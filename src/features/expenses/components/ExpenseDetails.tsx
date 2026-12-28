import { DetailsPane, Facts } from '@/components/layout/split';
import { AsyncView } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { appConfig } from '@/config/app.config';
import { useMoney } from '@/features/onboarding';
import { formatDay } from '@/features/organization/utils/format';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { formatMoment } from '@/utils/date';
import type { ExpenseAction } from '../hooks/useExpenseActions';
import { useExpense } from '../hooks/useExpenses';
import type { Expense } from '../services/expenses.service';
import { paidFrom, STATUSES } from '../utils/expense-text';

export function ExpenseDetails({ expenseId, actionsOf, onClose }: { expenseId: string; actionsOf: (expense: Expense) => ExpenseAction[]; onClose: () => void }) {
  const found = useExpense(expenseId);
  const { format } = useMoney();
  const { data } = found;
  return (
    <DetailsPane
      noun="expense" list="Expenses" onClose={onClose}
      actions={data && actionsOf(data).map(({ label, icon, danger, onSelect }) => <Button key={label} variant={label === 'Approve' ? 'primary' : 'outline'} size="sm" leftIcon={icon} className={cn(danger && 'text-danger')} onClick={onSelect}>{label}</Button>)}
    >
      <title>{`${data?.number ?? 'Expense'} · ${appConfig.name}`}</title>
      <AsyncView data={data} isLoading={found.isLoading} error={found.error && getErrorMessage(found.error)} onRetry={() => void found.refetch()}>
        {(expense) => {
          const { number, name, status, amount, note, category, date, branch, createdBy, createdAt, approvedBy, approvedAt, reversal, stock } = expense;
          return (
            <div className="flex flex-col gap-5 p-4 lg:p-6">
              <div>
                <p className="flex flex-wrap items-center gap-2 text-sm text-muted">{number}<Badge size="sm" variant={STATUSES[status].variant}>{STATUSES[status].label}</Badge></p>
                <h2 className="mt-1 text-lg font-semibold break-words">{name}</h2>
                <p className={cn('text-2xl font-semibold tabular-nums', status === 'reversed' && 'text-muted line-through')}>{format(amount)}</p>
              </div>
              {note && <p className="text-sm break-words whitespace-pre-line">{note}</p>}
              <Facts facts={[['Category', category], ['Paid on', formatDay(date)], ['Paid from', paidFrom(expense)], ['Store', branch]]} />
              <Facts
                facts={[
                  ['Added', `${formatMoment(createdAt)}, ${createdBy}`], ['Approved', approvedAt && `${formatMoment(approvedAt)}, ${approvedBy}`],
                  ['Reversed', reversal && `${formatMoment(reversal.at)}, ${reversal.by}`], ['Reason', reversal?.reason],
                ]}
              />
              {status === 'pending' && <p className="text-sm text-muted">{expense.register ? `The cash has left ${expense.register}. ` : ''}It counts in the accounts after its approval.</p>}
              {stock && <p className="text-sm text-muted">Goods to sell become a cost when they are sold.</p>}
            </div>
          );
        }}
      </AsyncView>
    </DetailsPane>
  );
}
