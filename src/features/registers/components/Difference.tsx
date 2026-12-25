import { useMoney } from '@/features/onboarding';

/** In words too, not only by colour. */
export function Difference({ value }: { value: number | null }) {
  const { format } = useMoney();
  if (value === null) return null;
  if (!value) return <span className="text-success">No difference</span>;
  return value < 0 ? <span className="text-danger">{format(-value)} missing</span> : <span className="text-warning">{format(value)} too much</span>;
}
