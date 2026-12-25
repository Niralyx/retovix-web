import { useState } from 'react';
import { appConfig } from '@/config/app.config';
import { useMoney } from '@/features/onboarding';
import { cn } from '@/lib/cn';
import { formatIso } from '@/utils/date';
import type { SalesReport } from '../services/reports.service';
import { barsOf, ticksOf } from '../utils/day-chart';

const MOST_LABELS = 6;

/** Sales after returns over time. The table of the page has the same numbers. */
export function DayChart({ days, from, to }: { days: SalesReport['days']; from: string; to: string }) {
  const { currency, format } = useMoney();
  const [active, setActive] = useState<number | null>(null);
  const { unit, bars } = barsOf(days, from, to);
  const best = bars.reduce((most, bar) => (bar.net > most.net ? bar : most), { date: from, net: 0, bills: 0 });
  // One bar says no more than the number above it.
  if (bars.length < 2) return null;

  const ticks = ticksOf(bars.map(({ net }) => net));
  const [low, high] = [ticks[0] ?? 0, ticks.at(-1) ?? 1];
  const place = (value: number) => ((value - low) / (high - low)) * 100;
  const middle = (i: number) => ((i + 0.5) / bars.length) * 100;
  const short = new Intl.NumberFormat(appConfig.locale, { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1 });
  const name = (date: string, full = false) => formatIso(date, 'en-GB', unit === 'month' ? { month: 'short', year: 'numeric' } : { ...(full && { weekday: 'short' as const }), day: 'numeric', month: 'short' });
  const every = Math.ceil(bars.length / MOST_LABELS);
  const shown = active === null ? undefined : bars[active];
  const title = unit === 'month' ? 'Sales by month' : 'Day by day';

  return (
    <section aria-label={title} className="px-4 md:px-6">
      <h2 className="font-semibold">{title}</h2>
      {best.net > 0 && <p className="mt-0.5 text-sm text-muted">Best {unit}: {name(best.date, true)}, {format(best.net)}</p>}
      <div
        role="img" aria-label={`Sales after returns, ${name(from)} to ${name(to)}. The numbers are in the table below.`}
        className="mt-5 grid grid-cols-[auto_1fr] gap-x-3 text-xs text-muted tabular-nums"
      >
        <div className="relative h-48">
          {/* Gives the column its width. */}
          <span className="invisible">{ticks.map((tick) => short.format(tick)).reduce((longest, text) => (text.length > longest.length ? text : longest), '')}</span>
          {ticks.map((tick) => <span key={tick} className="absolute end-0 translate-y-1/2 whitespace-nowrap" style={{ bottom: `${place(tick)}%` }}>{short.format(tick)}</span>)}
        </div>
        <div
          className="relative h-48"
          onPointerMove={(event) => {
            const { left, width } = event.currentTarget.getBoundingClientRect();
            setActive(Math.min(bars.length - 1, Math.max(0, Math.floor(((event.clientX - left) / width) * bars.length))));
          }}
          onPointerLeave={() => setActive(null)}
        >
          {ticks.map((tick) => <span key={tick} className={cn('absolute inset-x-0 border-t', tick === 0 ? 'border-control-line' : 'border-line')} style={{ bottom: `${place(tick)}%` }} />)}
          <div className="absolute inset-0 flex">
            {bars.map(({ date, net }, i) => (
              <span key={date} className={cn('relative min-w-0 flex-1', i === active && 'bg-subtle')}>
                {net !== 0 && (
                  <span
                    className={cn('absolute inset-x-px mx-auto max-w-6 bg-primary', net > 0 ? 'rounded-t-md' : 'rounded-b-md')}
                    style={{ bottom: `${place(Math.min(0, net))}%`, height: `max(2px, ${(Math.abs(net) / (high - low)) * 100}%)` }}
                  />
                )}
              </span>
            ))}
          </div>
          {shown && active !== null && (
            <div className="pointer-events-none absolute -top-2 z-10 rounded-md border border-control-line bg-ink px-3 py-2 whitespace-nowrap text-on-ink" style={{ left: `${middle(active)}%`, transform: `translateX(-${middle(active)}%)` }}>
              <p className="text-sm font-semibold">{format(shown.net)}</p>
              <p>{name(shown.date, true)} · {shown.bills === 1 ? '1 bill' : `${shown.bills} bills`}</p>
            </div>
          )}
        </div>
        <span />
        <div className="relative mt-2 h-4">
          {bars.map(({ date }, i) => i % every === 0 && <span key={date} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${middle(i)}%` }}>{name(date)}</span>)}
        </div>
      </div>
    </section>
  );
}
