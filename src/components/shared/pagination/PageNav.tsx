import { ChevronLeft, ChevronRight } from 'lucide-react';
import { IconButton } from '@/components/ui/button';

interface PageNavProps {
  page: number;
  pageSize: number;
  total: number;
  /** Rows on this page. */
  count: number;
  onPage: (page: number) => void;
}

/** "26 - 50 of 120" below a list, with the arrows when there is more than one page. */
export function PageNav({ page, pageSize, total, count, onPage }: PageNavProps) {
  const pages = Math.ceil(total / pageSize);
  return (
    <nav aria-label="Pages" className="flex items-center justify-end gap-3 px-4 py-3 text-sm md:px-6">
      <p role="status" className="text-muted tabular-nums">{(page - 1) * pageSize + 1} - {(page - 1) * pageSize + count} of {total}</p>
      {pages > 1 && (
        <>
          <IconButton icon={ChevronLeft} variant="outline" label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)} />
          <IconButton icon={ChevronRight} variant="outline" label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)} />
        </>
      )}
    </nav>
  );
}
