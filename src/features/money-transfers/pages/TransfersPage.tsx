import { ArrowLeftRight, MoreVertical, Plus, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { generatePath, Link, useNavigate, useParams } from 'react-router-dom';
import { rowLink, SplitView } from '@/components/layout/split';
import { ListDownload } from '@/components/shared/download';
import { PageNav } from '@/components/shared/pagination';
import { ReverseDialog } from '@/components/shared/reverse';
import { AsyncView, EmptyState, NoResults } from '@/components/shared/states';
import { Badge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { SearchInput } from '@/components/ui/fields';
import { appConfig } from '@/config/app.config';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { useAccounts } from '@/features/accounts/hooks/useAccounts';
import { useMoney } from '@/features/onboarding';
import { formatDay } from '@/features/organization/utils/format';
import { cn } from '@/lib/cn';
import { getErrorMessage } from '@/services/api-error';
import { TransferDetails } from '../components/TransferDetails';
import { TransferDialog } from '../components/TransferDialog';
import { TransferFilters } from '../components/TransferFilters';
import { TransferPaper } from '../components/TransferPaper';
import { useTransferFilter } from '../hooks/useTransferFilter';
import { useChangeTransfers, useOpenRegisters, useTransfers } from '../hooks/useTransfers';
import { moneyTransfersService, type Transfer } from '../services/money-transfers.service';
import { KINDS, placeOf } from '../utils/transfer-text';

const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

/** Money that only changed its place, newest first, and the open one beside the list. */
export function TransfersPage() {
  const navigate = useNavigate();
  const { transferId } = useParams();
  const filter = useTransferFilter();
  const { query, change, count, clearAll, cleared, address, adding, setAdding } = filter;
  const { search, page, ...filters } = query;
  const accounts = useAccounts();
  const registers = useOpenRegisters();
  const transfers = useTransfers(query);
  const save = useChangeTransfers();
  const { format } = useMoney();
  const [reversing, setReversing] = useState<Transfer | null>(null);
  const { accounts: all = [], today = '', startDate } = accounts.data ?? {};
  const failed = [accounts, registers, transfers].find(({ isError }) => isError) ?? transfers;
  const add = <Button leftIcon={Plus} onClick={() => setAdding(true)}>New Transfer</Button>;
  const first = startDate ? <EmptyState icon={ArrowLeftRight} title="No transfers yet" description="Cash that you take to the bank, UPI money that moves to your bank, and your own money that you put in or take out." action={add} />
    : <EmptyState icon={ArrowLeftRight} title="Accounts come first" description="Enter your cash and bank balance once. Then you can move money between them." action={<Button onClick={() => void navigate(ROUTES.accounts)}>Set Up Accounts</Button>} />;
  const dayText = query.from && query.to ? `${query.from} to ${query.to}` : today;
  return (
    <SplitView details={transferId && <TransferDetails key={transferId} transferId={transferId} onReverse={setReversing} onClose={() => void navigate({ pathname: ROUTES.transfers, search: address })} />}>
      {!transferId && <title>{`Money Transfer · ${appConfig.name}`}</title>}
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="me-auto text-lg font-semibold">Money Transfer</h1>
        {startDate && (
          <>
            <SearchInput label="Search transfers" hideLabel placeholder="Number or description" maxLength={100} className="w-full max-md:order-last md:w-72" key={cleared} defaultValue={cleared ? '' : search} onSearch={(text) => { if (text.trim() !== search) change({ search: text.trim() }); }} />
            <ListDownload
              name={`Money transfers ${dayText}`} disabled={!transfers.data?.total} load={() => moneyTransfersService.file({ search, ...filters })}
              sheet={async (items) => (await import('../utils/transfer-file')).transferSheet(items)} paper={(items) => <TransferPaper transfers={items} filter={query} />}
            />
            {add}
          </>
        )}
      </header>
      {startDate && <TransferFilters filter={filter} accounts={all} today={today} />}
      <AsyncView
        data={accounts.data && registers.data && transfers.data} isLoading={accounts.isLoading || registers.isLoading || transfers.isLoading} error={failed.error && getErrorMessage(failed.error)} onRetry={() => void failed.refetch()} isEmpty={({ total }) => total === 0}
        empty={<div className="p-4 md:p-6">{search || count ? <NoResults onClear={clearAll} /> : first}</div>}
      >
        {({ items, total, pageSize, ownerIn, ownerOut }) => (
          <>
            <dl className="flex flex-wrap gap-x-6 gap-y-1 border-b border-line px-4 py-2.5 text-sm md:px-6">
              <div className="flex gap-2"><dt className="text-muted">Owner put in</dt><dd className="font-semibold tabular-nums">{format(ownerIn)}</dd></div>
              <div className="flex gap-2"><dt className="text-muted">Owner took out</dt><dd className="font-semibold tabular-nums">{format(ownerOut)}</dd></div>
            </dl>
            <table aria-busy={transfers.isPlaceholderData} className={cn('w-full text-sm', transfers.isPlaceholderData && 'opacity-60')}>
              <thead className="border-b border-line text-xs text-muted">
                <tr>
                  <th scope="col" className={`${cell} ps-4 md:ps-6`}>From and to</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Date</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Kind</th>
                  <th scope="col" className={`${cell} hidden @4xl:table-cell`}>Description</th><th scope="col" className={amount}>Amount</th><th scope="col" className="w-12 pe-2 md:pe-4"><span className="sr-only">{uiText.actions}</span></th>
                </tr>
              </thead>
              <tbody>
                {items.map((transfer) => {
                  const { id, number, kind, date, note, reversal } = transfer;
                  return (
                    <tr key={id} className={cn('relative border-b border-line', id === transferId ? 'bg-primary-subtle' : 'hover:bg-page')}>
                      <td className={`${cell} ps-4 md:ps-6`}>
                        <Link to={{ pathname: generatePath(ROUTES.transfer, { transferId: id }), search: address }} aria-current={id === transferId ? 'true' : undefined} className={`break-words ${rowLink}`}>{placeOf(transfer, 'from')} to {placeOf(transfer, 'to')}</Link>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted">{number}<span className="@2xl:hidden">{formatDay(date)}</span>{reversal && <Badge size="sm">Reversed</Badge>}</p>
                      </td>
                      <td className={`${cell} hidden whitespace-nowrap @2xl:table-cell`}>{formatDay(date)}</td><td className={`${cell} hidden @2xl:table-cell`}>{KINDS[kind]}</td><td className={`${cell} hidden break-words text-muted @4xl:table-cell`}>{note}</td>
                      <td className={cn(amount, 'font-medium', reversal && 'text-muted line-through')}>{format(transfer.amount)}</td>
                      <td className="py-1.5 pe-2 text-end align-top md:pe-4">
                        {!reversal && <div className="relative"><DropdownMenu placement="bottom-end" items={[{ label: 'Reverse', icon: Undo2, onSelect: () => setReversing(transfer) }]} trigger={(props) => <IconButton {...props} icon={MoreVertical} label={uiText.actionsFor(number)} variant="ghost" />} /></div>}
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
      {startDate && registers.data && adding && <TransferDialog accounts={all} registers={registers.data} today={today} onClose={() => setAdding(false)} />}
      {reversing && (
        <ReverseDialog number={reversing.number} noun="Transfer" onReverse={(reason) => save.mutateAsync(() => moneyTransfersService.reverse(reversing.id, reason))} onClose={() => setReversing(null)}>
          {format(reversing.amount)} goes back from {placeOf(reversing, 'to')} to {placeOf(reversing, 'from')} today. It stays in the list, marked as reversed.
          {reversing.register && ` If ${reversing.register} is still open, ${reversing.registerSide === 'to' ? 'take this cash out of' : 'put this cash back into'} its drawer.`}
        </ReverseDialog>
      )}
    </SplitView>
  );
}
