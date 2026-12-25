import { Link } from 'react-router-dom';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ROUTES } from '@/config/routes';
import { uiText } from '@/constants/ui-text';
import { getErrorMessage } from '@/services/api-error';
import { useItems } from '../hooks/useItems';

const link = 'rounded-md underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-focus';

/** The first items at or below their reorder point. Nothing is shown when none is. */
export function LowStockToday() {
  const { data, error, refetch } = useItems({ search: '', status: 'low', page: 1, pageSize: 5 });
  if (error) return <Alert variant="error" action={<Button variant="outline" size="sm" onClick={() => void refetch()}>{uiText.retry}</Button>}>{`Low stock: ${getErrorMessage(error)}`}</Alert>;
  if (!data?.total) return null;
  return (
    <section aria-labelledby="low-stock">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="low-stock" className="text-lg font-semibold">Low stock ({data.total})</h2>
        <Link to={`${ROUTES.items}?show=low`} className={`text-sm text-primary ${link}`}>See all</Link>
      </div>
      <ul className="mt-3 divide-y divide-line rounded-md border border-line bg-surface text-sm">
        {data.items.map(({ id, name, unit, onHand, reorderPoint, variantsCount, lowVariants }) => (
          <li key={id} className="flex items-center justify-between gap-4 px-4 py-3">
            <Link to={`${ROUTES.items}?show=low&item=${id}`} className={`min-w-0 font-medium break-words ${link}`}>{name}</Link>
            <p className="shrink-0 text-end text-muted tabular-nums">
              {variantsCount > 1 ? `${lowVariants} of ${variantsCount} variants low` : <><span className="font-semibold text-foreground">{`${onHand ?? 0} ${unit}`}</span>, reorder at {reorderPoint}</>}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
