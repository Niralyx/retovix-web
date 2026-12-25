import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { ActivityLine } from './ActivityLine';
import { SectionLoader } from './Loaders';

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
afterEach(() => vi.useRealTimers());

const line = () => document.querySelector('[data-activity]');

function Data({ work, quiet }: { work: () => Promise<string>; quiet: boolean }) {
  const { data } = useQuery({ queryKey: ['data'], queryFn: work, meta: { quiet } });
  return <p>{data ?? 'none'}</p>;
}

function start(quiet: boolean) {
  let finish = (_value: string) => {};
  const work = () => new Promise<string>((resolve) => (finish = resolve));
  const router = createMemoryRouter([{ path: '/', element: <><ActivityLine /><Data work={work} quiet={quiet} /></> }]);
  render(<QueryClientProvider client={new QueryClient()}><RouterProvider router={router} /></QueryClientProvider>);
  return (value: string) => finish(value);
}

it('shows a line while data is on its way, and only when it takes a moment', async () => {
  const finish = start(false);
  expect(line()).toBeNull();
  await act(async () => vi.advanceTimersByTime(10));
  await act(async () => vi.advanceTimersByTime(150));
  expect(line()).not.toBeNull();
  await act(async () => finish('here'));
  expect(await screen.findByText('here')).toBeVisible();
  await act(async () => vi.advanceTimersByTime(10));
  await act(async () => vi.advanceTimersByTime(500));
  expect(line()).toBeNull();
});

it('stays away from data that is asked for again and again', async () => {
  start(true);
  await act(async () => vi.advanceTimersByTime(10));
  await act(async () => vi.advanceTimersByTime(1000));
  expect(line()).toBeNull();
});

it('says that it is loading', () => {
  render(<SectionLoader label="Loading items" />);
  expect(screen.getByRole('status')).toHaveTextContent('Loading items');
});
