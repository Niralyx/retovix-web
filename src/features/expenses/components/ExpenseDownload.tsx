import { useMutation } from '@tanstack/react-query';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Printed } from '@/components/shared/receipt';
import { IconButton } from '@/components/ui/button';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/services/api-error';
import { saveFile } from '@/utils/dom';
import { expensesService, type Expense, type ExpenseFilter } from '../services/expenses.service';
import { ExpensePaper } from './ExpensePaper';

/** Everything that the filters find, not only the open page. */
export function ExpenseDownload({ filter, today, disabled }: { filter: ExpenseFilter; today: string; disabled: boolean }) {
  const [paper, setPaper] = useState<{ expenses: Expense[]; filter: ExpenseFilter } | null>(null);
  const load = useMutation({
    mutationFn: async (kind: 'excel' | 'paper') => {
      const { items, total } = await expensesService.file(filter);
      if (kind === 'excel') {
        // The writer is only needed here, so the page does not load it.
        const { expenseSheet } = await import('../utils/expense-file');
        saveFile(`Expenses ${filter.from && filter.to ? `${filter.from} to ${filter.to}` : today}.xlsx`, expenseSheet(items));
      } else setPaper({ expenses: items, filter });
      if (total > items.length) toast.warning(`Only the newest ${items.length} of ${total} are in the file. Choose fewer days for the others.`);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
  useEffect(() => {
    if (!paper) return undefined;
    const done = () => setPaper(null);
    window.addEventListener('afterprint', done, { once: true });
    window.print();
    return () => window.removeEventListener('afterprint', done);
  }, [paper]);
  return (
    <>
      <DropdownMenu
        placement="bottom-end" items={[{ label: 'Excel file', icon: FileSpreadsheet, onSelect: () => load.mutate('excel') }, { label: 'Print or save as PDF', icon: Printer, onSelect: () => load.mutate('paper') }]}
        trigger={(props) => <IconButton {...props} icon={Download} label="Download" variant="outline" disabled={disabled} isLoading={load.isPending} />}
      />
      {paper && <Printed><ExpensePaper {...paper} /></Printed>}
    </>
  );
}
