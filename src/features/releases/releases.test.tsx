import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { WhatsNewDialog } from './components/WhatsNewDialog';
import { WhatsNewLink } from './components/WhatsNewLink';
import { RoadmapPage } from './pages/RoadmapPage';
import { VersionHistoryPage } from './pages/VersionHistoryPage';
import { VersionPage } from './pages/VersionPage';
import { releasesService, type Release, type Releases } from './services/releases.service';

const release = (id: string, changes: Partial<Release>): Release => ({ id, number: '1.0', name: 'First Release', description: 'All you need to bill.', status: 'released', releaseDate: '2027-01-15', expected: '', entries: [], ...changes });
const V3 = release('r3', { number: '3.0', name: 'Advanced Inventory', status: 'planned', releaseDate: null, entries: [{ category: 'feature', text: 'Batches with expiry dates' }] });
const V2 = release('r2', { number: '2.0', name: 'Faster counters', status: 'in_progress', releaseDate: null, expected: 'Early 2027', entries: [{ category: 'feature', text: 'Billing without internet' }] });
const V1 = release('r1', { entries: [{ category: 'feature', text: 'Hold a bill' }, { category: 'fix', text: 'Long names fit' }, { category: 'breaking', text: 'Old links stop working' }] });
const answer = (changes: Partial<Releases> = {}): Releases => ({ latestId: 'r1', unreadId: null, items: [V3, V2, V1], ...changes });

const list = vi.spyOn(releasesService, 'list');
const markRead = vi.spyOn(releasesService, 'markRead');
beforeEach(() => {
  sessionStorage.clear();
  list.mockReset().mockResolvedValue(answer());
  markRead.mockReset().mockResolvedValue();
});
afterEach(() => sessionStorage.clear());

function start(path: string) {
  const router = createMemoryRouter([
    { path: '/', element: <><WhatsNewLink current={false} /><WhatsNewDialog /></> },
    { path: '/whats-new', element: <VersionHistoryPage /> }, { path: '/whats-new/:number', element: <VersionPage /> }, { path: '/roadmap', element: <RoadmapPage /> },
  ], { initialEntries: [path] });
  const view = render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><RouterProvider router={router} /></QueryClientProvider>);
  return { user: userEvent.setup(), at: () => router.state.location.pathname, unmount: view.unmount };
}

it('announces a new version once, until it is marked as read', async () => {
  list.mockResolvedValue(answer({ unreadId: 'r1' }));
  const { user } = start('/');
  const dialog = await screen.findByRole('dialog', { name: "What's new in version 1.0" });
  expect(within(dialog).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Old links stop working', 'Hold a bill', 'Long names fit']);
  expect(screen.getByRole('link', { name: "What's New, a new version", hidden: true })).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: 'Mark as Read' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  expect(markRead).toHaveBeenCalledWith('r1');
  expect(screen.getByRole('link', { name: "What's New" })).toBeVisible();
});

it('stays open when marking fails, and closing puts it off without marking', async () => {
  list.mockResolvedValue(answer({ unreadId: 'r1' }));
  markRead.mockRejectedValueOnce(new Error('offline'));
  const first = start('/');
  await first.user.click(await screen.findByRole('button', { name: 'Mark as Read' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Mark as Read' })).toBeEnabled());
  await first.user.click(screen.getByRole('button', { name: 'Close' }));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(markRead).toHaveBeenCalledTimes(1);
  first.unmount();
  start('/');
  expect(await screen.findByRole('link', { name: "What's New, a new version" })).toBeVisible();
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('leads to all changes, which counts as reading them', async () => {
  list.mockResolvedValue(answer({ unreadId: 'r1' }));
  const { user, at } = start('/');
  await user.click(await screen.findByRole('button', { name: 'See All Changes' }));
  await waitFor(() => expect(at()).toBe('/whats-new/1.0'));
  expect(await screen.findByText('Released on 15 January 2027')).toBeVisible();
  expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['Breaking Changes', 'New Features', 'Bug Fixes']);
  await waitFor(() => expect(markRead).toHaveBeenCalledTimes(1));
});

it('lists only released versions in the history', async () => {
  start('/whats-new');
  expect(await screen.findByRole('heading', { name: /1\.0 First Release/ })).toBeVisible();
  expect(screen.queryByText(/Advanced Inventory/)).toBeNull();
  expect(screen.getByRole('link', { name: 'All changes in 1.0' })).toHaveAttribute('href', '/whats-new/1.0');
});

it('says so while nothing is released, and for the notes of a planned version', async () => {
  list.mockResolvedValue(answer({ latestId: null, items: [V3, V2] }));
  const { unmount } = start('/whats-new');
  expect(await screen.findByText('No version is published yet')).toBeVisible();
  unmount();
  start('/whats-new/2.0');
  expect(await screen.findByText('This version is not released')).toBeVisible();
  expect(screen.queryByText('Billing without internet')).toBeNull();
});

it('shows the roadmap with the next version first, and never as available', async () => {
  start('/roadmap');
  await screen.findByText('Not available yet');
  expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual(['2.0 Faster counters', '3.0 Advanced Inventory']);
  expect(screen.getByText('In Progress')).toBeVisible();
  expect(screen.getByText('Expected: Early 2027')).toBeVisible();
  expect(screen.getByText('No date yet')).toBeVisible();
  expect(screen.queryByText(/First Release/)).toBeNull();
});

it('offers to try again when the versions do not load', async () => {
  list.mockRejectedValueOnce(new Error('offline'));
  const { user } = start('/whats-new');
  await user.click(await screen.findByRole('button', { name: 'Try again' }));
  expect(await screen.findByRole('heading', { name: /1\.0 First Release/ })).toBeVisible();
});
