import { MoreVertical, Plus } from 'lucide-react';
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
import { RecordDetails } from '../components/RecordDetails';
import { RecordDialog } from '../components/RecordDialog';
import { RecordDownload } from '../components/RecordDownload';
import { RecordFilters } from '../components/RecordFilters';
import { ReverseRecordDialog } from '../components/ReverseRecordDialog';
import { useRecordActions } from '../hooks/useRecordActions';
import { useRecordFilter } from '../hooks/useRecordFilter';
import { useRecordKind } from '../hooks/useRecordKind';
import { useRecordOptions, useRecords } from '../hooks/useRecords';
import type { MoneyRecord } from '../services/money-records.service';
import { accountOf, STATUSES } from '../utils/record-text';

const cell = 'px-3 py-3 text-start align-top';
const amount = 'px-3 py-3 text-end align-top tabular-nums';

/** Expenses or income, newest first, and the open one beside the list. */
export function RecordsPage() {
  const kind = useRecordKind();
  const navigate = useNavigate();
  const { recordId } = useParams();
  const filter = useRecordFilter();
  const { query, change, count, clearAll, cleared, address, adding, setAdding } = filter;
  const { search, page, ...filters } = query;
  const options = useRecordOptions();
  const records = useRecords(query);
  const { format } = useMoney();
  const canSetUp = usePermission().can('account.manage');
  const [dialog, setDialog] = useState<{ type: 'edit' | 'reverse'; record: MoneyRecord } | null>(null);
  const close = () => void navigate({ pathname: kind.routes.list, search: address });
  const actionsOf = useRecordActions({ edit: (record) => setDialog({ type: 'edit', record }), reverse: (record) => setDialog({ type: 'reverse', record }), onDeleted: ({ id }) => { if (id === recordId) close(); } });
  const ready = options.data?.ready;
  const add = <Button leftIcon={Plus} onClick={() => setAdding(true)}>{`New ${kind.one}`}</Button>;
  const failed = options.isError ? options : records;
  const first = ready ? <EmptyState icon={kind.icon} title={`No ${kind.many.toLowerCase()} yet`} description={kind.empty} action={add} />
    : <EmptyState icon={kind.icon} title="Accounts come first" description={canSetUp ? `Enter your cash and bank balance once. ${kind.setUp}` : 'Ask the owner or accountant to set up the accounts. Then you can start here.'} {...(canSetUp && { action: <Button onClick={() => void navigate(ROUTES.accounts)}>Set Up Accounts</Button> })} />;
  return (
    <SplitView details={recordId && <RecordDetails key={recordId} recordId={recordId} actionsOf={actionsOf} onClose={close} />}>
      {!recordId && <title>{`${kind.many} · ${appConfig.name}`}</title>}
      <header className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 md:px-6">
        <h1 className="me-auto text-lg font-semibold">{kind.many}</h1>
        {ready && options.data && (
          <>
            <SearchInput label={`Search ${kind.many.toLowerCase()}`} hideLabel placeholder="Number, name or description" maxLength={100} className="w-full max-md:order-last md:w-72" key={cleared} defaultValue={cleared ? '' : search} onSearch={(text) => { if (text.trim() !== search) change({ search: text.trim() }); }} />
            <RecordDownload filter={{ search, ...filters }} today={options.data.today} disabled={!records.data?.total} />
            {add}
          </>
        )}
      </header>
      {ready && options.data && <RecordFilters filter={filter} options={options.data} />}
      <AsyncView
        data={options.data && records.data} isLoading={options.isLoading || records.isLoading} error={failed.error && getErrorMessage(failed.error)} onRetry={() => void failed.refetch()} isEmpty={({ total }) => total === 0}
        empty={<div className="p-4 md:p-6">{search || count ? <NoResults onClear={clearAll} /> : first}</div>}
      >
        {({ items, total, pageSize, approvedAmount, pendingAmount }) => (
          <>
            <dl className="flex flex-wrap gap-x-6 gap-y-1 border-b border-line px-4 py-2.5 text-sm md:px-6">
              <div className="flex gap-2"><dt className="text-muted">Approved</dt><dd className="font-semibold tabular-nums">{format(approvedAmount)}</dd></div>
              <div className="flex gap-2"><dt className="text-muted">Pending</dt><dd className="font-semibold tabular-nums">{format(pendingAmount)}</dd></div>
            </dl>
            <table aria-busy={records.isPlaceholderData} className={cn('w-full text-sm', records.isPlaceholderData && 'opacity-60')}>
              <thead className="border-b border-line text-xs text-muted">
                <tr>
                  <th scope="col" className={`${cell} ps-4 md:ps-6`}>Name</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Date</th><th scope="col" className={`${cell} hidden @2xl:table-cell`}>Category</th>
                  <th scope="col" className={`${cell} hidden @4xl:table-cell`}>{kind.account.replace(/ (.)/, (word) => word.toLowerCase())}</th><th scope="col" className={`${cell} hidden @xl:table-cell`}>Status</th><th scope="col" className={amount}>Amount</th>
                  <th scope="col" className="w-12 pe-2 md:pe-4"><span className="sr-only">{uiText.actions}</span></th>
                </tr>
              </thead>
              <tbody>
                {items.map((record) => {
                  const { id, number, name, date, category, branch, status } = record;
                  const badge = <Badge size="sm" variant={STATUSES[status].variant}>{STATUSES[status].label}</Badge>;
                  const actions = actionsOf(record);
                  return (
                    <tr key={id} className={cn('relative border-b border-line', id === recordId ? 'bg-primary-subtle' : 'hover:bg-page')}>
                      <td className={`${cell} ps-4 md:ps-6`}>
                        <Link to={{ pathname: generatePath(kind.routes.one, { recordId: id }), search: address }} aria-current={id === recordId ? 'true' : undefined} className={`break-words ${rowLink}`}>{name}</Link>
                        <p className="mt-0.5 text-xs text-muted">{number}<span className="@2xl:hidden"> · {formatDay(date)}</span></p>
                        <div className="mt-1 @xl:hidden">{badge}</div>
                      </td>
                      <td className={`${cell} hidden whitespace-nowrap @2xl:table-cell`}>{formatDay(date)}</td><td className={`${cell} hidden break-words @2xl:table-cell`}>{category}</td>
                      <td className={`${cell} hidden break-words @4xl:table-cell`}>{accountOf(record)}{(options.data?.stores.length ?? 0) > 1 && <p className="text-xs text-muted">{branch}</p>}</td>
                      <td className={`${cell} hidden @xl:table-cell`}>{badge}</td><td className={cn(amount, 'font-medium', status === 'reversed' && 'text-muted line-through')}>{format(record.amount)}</td>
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
      {ready && options.data && adding && <RecordDialog record={null} options={options.data} onClose={() => setAdding(false)} />}
      {options.data && dialog?.type === 'edit' && <RecordDialog record={dialog.record} options={options.data} onClose={() => setDialog(null)} />}
      {dialog?.type === 'reverse' && <ReverseRecordDialog record={dialog.record} onClose={() => setDialog(null)} />}
    </SplitView>
  );
}
