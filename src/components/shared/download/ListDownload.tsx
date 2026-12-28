import { useMutation } from '@tanstack/react-query';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { Printed } from '@/components/shared/receipt';
import { IconButton } from '@/components/ui/button';
import { DropdownMenu } from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toast';
import { getErrorMessage } from '@/services/api-error';
import { saveFile } from '@/utils/dom';

interface DownloadProps<T> {
  /** Of the file, without its ending. */
  name: string;
  disabled: boolean;
  load: () => Promise<T>;
  /** Import the writer in here, so that the page does not load it. */
  sheet: (data: T) => Promise<Blob>;
  paper: (data: T) => ReactNode;
}
interface ListDownloadProps<T> extends Omit<DownloadProps<T[]>, 'load'> {
  /** Everything that the filters find, not only the open page. `total` is higher when it is too much for one file. */
  load: () => Promise<{ items: T[]; total: number }>;
}

/** A list as an Excel file, on paper or as a PDF file. */
export function ListDownload<T>({ load, ...props }: ListDownloadProps<T>) {
  const loadItems = async () => {
    const { items, total } = await load();
    if (total > items.length) toast.warning(`Only the newest ${items.length} of ${total} are in the file. Choose fewer days for the others.`);
    return items;
  };
  return <ReportDownload {...props} load={loadItems} />;
}

/** The same for one report. */
export function ReportDownload<T>({ name, disabled, load, sheet, paper }: DownloadProps<T>) {
  const [printed, setPrinted] = useState<ReactNode>(null);
  const download = useMutation({
    mutationFn: async (target: 'excel' | 'paper') => {
      const data = await load();
      if (target === 'excel') saveFile(`${name}.xlsx`, await sheet(data));
      else setPrinted(paper(data));
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
  useEffect(() => {
    if (!printed) return undefined;
    const done = () => setPrinted(null);
    window.addEventListener('afterprint', done, { once: true });
    window.print();
    return () => window.removeEventListener('afterprint', done);
  }, [printed]);
  return (
    <>
      <DropdownMenu
        placement="bottom-end" items={[{ label: 'Excel file', icon: FileSpreadsheet, onSelect: () => download.mutate('excel') }, { label: 'Print or save as PDF', icon: Printer, onSelect: () => download.mutate('paper') }]}
        trigger={(props) => <IconButton {...props} icon={Download} label="Download" variant="outline" disabled={disabled} isLoading={download.isPending} />}
      />
      {printed && <Printed>{printed}</Printed>}
    </>
  );
}
