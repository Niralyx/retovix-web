import { useMutation } from '@tanstack/react-query';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Printed } from '@/components/shared/receipt';
import { IconButton } from '@/components/ui/button';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/services/api-error';
import { saveFile } from '@/utils/dom';
import { useRecordKind } from '../hooks/useRecordKind';
import type { MoneyRecord, RecordFilter } from '../services/money-records.service';
import { RecordPaper } from './RecordPaper';

/** Everything that the filters find, not only the open page. */
export function RecordDownload({ filter, today, disabled }: { filter: RecordFilter; today: string; disabled: boolean }) {
  const kind = useRecordKind();
  const [paper, setPaper] = useState<{ records: MoneyRecord[]; filter: RecordFilter } | null>(null);
  const load = useMutation({
    mutationFn: async (target: 'excel' | 'paper') => {
      const { items, total } = await kind.service.file(filter);
      if (target === 'excel') {
        // The writer is only needed here, so the page does not load it.
        const { recordSheet } = await import('../utils/record-file');
        saveFile(`${kind.many} ${filter.from && filter.to ? `${filter.from} to ${filter.to}` : today}.xlsx`, recordSheet(kind, items));
      } else setPaper({ records: items, filter });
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
      {paper && <Printed><RecordPaper {...paper} /></Printed>}
    </>
  );
}
