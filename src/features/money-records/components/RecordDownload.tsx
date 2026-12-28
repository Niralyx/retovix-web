import { ListDownload } from '@/components/shared/download';
import { useRecordKind } from '../hooks/useRecordKind';
import type { RecordFilter } from '../services/money-records.service';
import { RecordPaper } from './RecordPaper';

export function RecordDownload({ filter, today, disabled }: { filter: RecordFilter; today: string; disabled: boolean }) {
  const kind = useRecordKind();
  return (
    <ListDownload
      name={`${kind.many} ${filter.from && filter.to ? `${filter.from} to ${filter.to}` : today}`} disabled={disabled} load={() => kind.service.file(filter)}
      sheet={async (records) => (await import('../utils/record-file')).recordSheet(kind, records)} paper={(records) => <RecordPaper records={records} filter={filter} />}
    />
  );
}
