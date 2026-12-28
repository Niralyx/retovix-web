import { MoreVertical, Plus, Wallet } from 'lucide-react';
import { useState } from 'react';
import { generatePath, Link, useNavigate, useParams } from 'react-router-dom';
import { rowLink, SplitView } from '@/components/layout/split';
import { PageNav } from '@/components/shared/pagination';
import { AsyncView, EmptyState, NoResults } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { SearchInput } from '@/components/ui/fields';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { usePermission } from '@/features/auth';
import { useMoney } from '@/features/onboarding';
import { formatDay } from '@/features/organization/utils/format';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { ExpenseDetails } from '../components/ExpenseDetails';
import { ExpenseDialog } from '../components/ExpenseDialog';
import { ExpenseDownload } from '../components/ExpenseDownload';
import { ExpenseFilters } from '../components/ExpenseFilters';
import { ReverseDialog } from '../components/ReverseDialog';
import { useExpenseActions } from '../hooks/useExpenseActions';
import { useExpenseFilter } from '../hooks/useExpenseFilter';
import { useExpenseOptions, useExpenses } from '../hooks/useExpenses';
import type { Expense } from '../services/expenses.service';
import { paidFrom, STATUSES } from '../utils/expense-text';

const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

/** What the shop pays for, newest first, and the open one beside the list. */
export function ExpensesPage() {
  const navigate = useNavigate();
  const { expenseId } = useParams();
  const filter = useExpenseFilter();
  const { query, change, count, clearAll, cleared, address, adding, setAdding } = filter;
  const { search, page, ...filters } = query;
  const options = useExpenseOptions();
  const expenses = useExpenses(query);
  const { format } = useMoney();
  const canSetUp = usePermission().can('account.manage');
  const [dialog, setDialog] = useState<{ type: 'edit' | 'reverse'; expense: Expense } | null>(null);
  const close = () => void navigate({ pathname: ROUTES.expenses, search: address });
  const actionsOf = useExpenseActions({ edit: (expense) => setDialog({ type: 'edit', expense }), reverse: (expense) => setDialog({ type: 'reverse', expense }), onDeleted: ({ id }) => { if (id === expenseId) close(); } });
  const ready = options.data?.ready;
  const add = <Button leftIcon={Plus} onClick={() => setAdding(true)}>New Expense</Button>;
  const failed = options.isError ? options : expenses;
  const first = ready ? <EmptyState icon={Wallet} title="No expenses yet" description="Rent, wages, electricity and everything else the shop pays for." action={add} />
    : <EmptyState icon={Wallet} title="Accounts come first" description={canSetUp ? 'Enter your cash and bank balance once. Then every expense is taken from the right one.' : 'Ask the owner or accountant to set up the accounts. Then you can add expenses.'} {...(canSetUp && { action: <Button onClick={() => void navigate(ROUTES.accounts)}>Set Up Accounts</Button> })} />;
  return (
    <SplitView details={expenseId && <ExpenseDetails key={expenseId} expenseId={expenseId} actionsOf={actionsOf} onClose={close} />}>
      {!expenseId && <title>{`Expenses · ${appConfig.name}`}</title>}
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="me-auto text-lg font-semibold">Expenses</h1>
        {ready && options.data && (
          <>
            <SearchInput label="Search expenses" hideLabel placeholder="Number, name or description" maxLength={100} className="w-full max-md:order-last md:w-72" key={cleared} defaultValue={cleared ? '' : search} onSearch={(text) => { if (text.trim() !== search) change({ search: text.trim() }); }} />
            <ExpenseDownload filter={{ search, ...filters }} today={options.data.today} disabled={!expenses.data?.total} />
            {add}
          </>
        )}
      </header>
      {ready && options.data && <ExpenseFilters filter={filter} options={options.data} />}
      <AsyncView
        data={options.data && expenses.data} isLoading={options.isLoading || expenses.isLoading} error={failed.error && getErrorMessage(failed.error)} onRetry={() => void failed.refetch()} isEmpty={({ total }) => total === 0}
        empty={<div className="p-4 md:p-6">{search || count ? <NoResults onClear={clearAll} /> : first}</div>}
      >
        {({ items, total, pageSize, approvedAmount, pendingAmount }) => (
          <>
            <dl className="flex flex-wrap gap-x-6 gap-y-1 border-b border-line px-4 py-2.5 text-sm md:px-6">
              <div className="flex gap-2"><dt className="text-muted">Approved</dt><dd className="font-semibold tabular-nums">{format(approvedAmount)}</dd></div>
              <div className="flex gap-2"><dt className="text-muted">Pending</dt><dd className="font-semibold tabular-nums">{format(pendingAmount)}</dd></div>
            </dl>
            <table aria-busy={expenses.isPlaceholderData} className={cn('w-full text-sm', expenses.isPlaceholderData && 'opacity-60')}>
              <thead className="border-b border-line text-xs text-muted">
                <tr>
                  <th scope="col" className={`${cell} ps-4 md:ps-6`}>Name</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Date</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Category</th>
                  <th scope="col" className={`${cell} hidden @4xl:table-cell`}>Paid from</th><th scope="col" className={`${cell} hidden @xl:table-cell`}>Status</th><th scope="col" className={amount}>Amount</th>
                  <th scope="col" className="w-12 pe-2 md:pe-4"><span className="sr-only">{uiText.actions}</span></th>
                </tr>
              </thead>
              <tbody>
                {items.map((expense) => {
                  const { id, number, name, date, category, branch, status } = expense;
                  const badge = <Badge size="sm" variant={STATUSES[status].variant}>{STATUSES[status].label}</Badge>;
                  const actions = actionsOf(expense);
                  return (
                    <tr key={id} className={cn('relative border-b border-line', id === expenseId ? 'bg-primary-subtle' : 'hover:bg-page')}>
                      <td className={`${cell} ps-4 md:ps-6`}>
                        <Link to={{ pathname: generatePath(ROUTES.expense, { expenseId: id }), search: address }} aria-current={id === expenseId ? 'true' : undefined} className={`break-words ${rowLink}`}>{name}</Link>
                        <p className="mt-0.5 text-xs text-muted">{number}<span className="@2xl:hidden"> · {formatDay(date)}</span></p>
                        <div className="mt-1 @xl:hidden">{badge}</div>
                      </td>
                      <td className={`${cell} hidden whitespace-nowrap @2xl:table-cell`}>{formatDay(date)}</td><td className={`${cell} hidden break-words @2xl:table-cell`}>{category}</td>
                      <td className={`${cell} hidden break-words @4xl:table-cell`}>{paidFrom(expense)}{(options.data?.stores.length ?? 0) > 1 && <p className="text-xs text-muted">{branch}</p>}</td>
                      <td className={`${cell} hidden @xl:table-cell`}>{badge}</td><td className={cn(amount, 'font-medium', status === 'reversed' && 'text-muted line-through')}>{format(expense.amount)}</td>
                      <td className="py-1.5 pe-2 text-end align-top md:pe-4">
                        {actions.length > 0 && <div className="relative"><DropdownMenu placement="bottom-end" items={actions} trigger={(props) => <IconButton {...props} icon={MoreVertical} label={uiText.actionsFor(number)} variant="ghost" />} /></div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <PageNav page={page} pageSize={pageSize} total={total} count={items.length} onPage={(next) => change({ page: next > 1 ? String(next) : '' })} />
          </>
        )}
      </AsyncView>
      {ready && options.data && adding && <ExpenseDialog expense={null} options={options.data} onClose={() => setAdding(false)} />}
      {options.data && dialog?.type === 'edit' && <ExpenseDialog expense={dialog.expense} options={options.data} onClose={() => setDialog(null)} />}
      {dialog?.type === 'reverse' && <ReverseDialog expense={dialog.expense} onClose={() => setDialog(null)} />}
    </SplitView>
  );
}
