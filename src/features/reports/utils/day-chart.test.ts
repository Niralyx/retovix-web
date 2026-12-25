import { expect, it } from 'vitest';
import { barsOf, ticksOf } from './day-chart';

const day = (date: string, net: number) => ({ date, net, bills: 1, sales: net, returns: 0, tax: 0 });

it('has a bar for every day, also without sales', () => {
  const { unit, bars } = barsOf([day('2026-12-03', 20), day('2026-12-01', 50)], '2026-12-01', '2026-12-03');
  expect(unit).toBe('day');
  expect(bars).toEqual([{ date: '2026-12-01', net: 50, bills: 1 }, { date: '2026-12-02', net: 0, bills: 0 }, { date: '2026-12-03', net: 20, bills: 1 }]);
});

it('adds up months when there are too many days', () => {
  const { unit, bars } = barsOf([day('2026-12-03', 20), day('2026-12-01', 50), day('2026-10-20', 7)], '2026-10-15', '2026-12-31');
  expect(unit).toBe('month');
  expect(bars.map(({ date, net }) => [date, net])).toEqual([['2026-10-01', 7], ['2026-11-01', 0], ['2026-12-01', 70]]);
});

it('uses round numbers and always shows 0', () => {
  expect(ticksOf([620, 407])).toEqual([0, 500, 1000]);
  expect(ticksOf([90, -40])).toEqual([-50, 0, 50, 100]);
  expect(ticksOf([0, 0])).toEqual([0, 1]);
});
