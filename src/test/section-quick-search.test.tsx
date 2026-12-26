import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RadioQuickSearch } from '@/components/music/RadioQuickSearch';
import { GamesQuickSearch } from '@/components/games/GamesQuickSearch';
import { SearchDialog } from '@/components/navigation/search-dialog';

const mocks = vi.hoisted(() => ({ navigate: vi.fn(), read: vi.fn(), stations: vi.fn() }));
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }));
vi.mock('@tanstack/react-query', () => { const client = { ensureQueryData: mocks.read }; return { useQueryClient: () => client }; });
vi.mock('@/lib/music/catalog', () => ({ searchOptions: (query: string) => ({ query }) }));
vi.mock('@/lib/live/catalog-options', () => ({ radioCatalogOptions: () => ({ stations: true }) }));
vi.mock('@/lib/music/live-stations', () => ({ searchStations: mocks.stations }));

class SearchWorker {
  static instances: SearchWorker[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  postMessage = vi.fn();
  terminate = vi.fn();
  constructor() { SearchWorker.instances.push(this); }
}
beforeEach(() => {
  HTMLElement.prototype.scrollIntoView = vi.fn();
  SearchWorker.instances = []; vi.stubGlobal('Worker', SearchWorker);
  mocks.stations.mockReturnValue([]);
  mocks.read.mockImplementation((opts: { query?: string }) => Promise.resolve(opts.query ? { artists: [], songs: [], more: false } : []));
});
afterEach(() => { cleanup(); vi.clearAllMocks(); vi.unstubAllGlobals(); localStorage.clear(); });

it('Radio opens a ranked song directly and saves only Radio history', async () => {
  mocks.read.mockImplementation((opts: { query?: string }) => Promise.resolve(opts.query ? {
    artists: [], songs: [{ id: 'song-1', title: 'My Love', artist: 'Test Artist', artistId: 'artist-1' }], more: false,
  } : []));
  const close = vi.fn();
  render(<RadioQuickSearch open onOpenChange={close} triggerRef={createRef()} />);
  expect(screen.getByRole('combobox')).toHaveFocus();
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'my love' } });
  await screen.findByRole('option', { name: /My Love Song/ });
  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' });
  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
  expect(mocks.navigate).toHaveBeenCalledWith({ to: '/radio/song/$artistId/$songId', params: { artistId: 'artist-1', songId: 'song-1' } });
  expect(close).toHaveBeenCalledWith(false);
  expect(JSON.parse(localStorage.getItem('ugatunes-recent-searches') ?? '[]')).toEqual(['my love']);
  expect(localStorage.getItem('library-recent-searches')).toBeNull();
});

it('Radio offers stations and artists and sends Enter to the full music search', async () => {
  mocks.read.mockImplementation((opts: { query?: string }) => Promise.resolve(opts.query ? {
    songs: [], artists: [{ id: 'cbs-artist', name: 'CBS Artist', trackCount: 3 }], more: false,
  } : []));
  mocks.stations.mockReturnValue([{ id: 'cbs', title: 'CBS', artistId: 'live-radio', station: { country: 'Uganda' } }]);
  render(<RadioQuickSearch open onOpenChange={vi.fn()} triggerRef={createRef()} />);
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'cbs' } });
  await screen.findByRole('option', { name: /CBS Live radio/ });
  expect(screen.getByRole('option', { name: /CBS Artist Artist/ })).toBeInTheDocument();
  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
  expect(mocks.navigate).toHaveBeenCalledWith({ to: '/radio/search', search: { q: 'cbs', page: 1 } });
});

it('Games previews keep category context, report the full count and hand it to the list', async () => {
  const view = render(<GamesQuickSearch open categorySlug="puzzle" categoryName="Puzzle" onOpenChange={vi.fn()} triggerRef={createRef()} />);
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'jigswa' } });
  await waitFor(() => expect(SearchWorker.instances[0]?.postMessage).toHaveBeenCalledWith({ id: 1, query: 'jigswa', limit: 5, category: 'Puzzle' }));
  const worker = SearchWorker.instances[0];
  worker?.onmessage?.({ data: { id: 1, total: 72, items: [{ slug: 'jigsaw', title: 'Jigsaw', category: 'Puzzle' }], error: null } });
  await screen.findByRole('option', { name: /Jigsaw Puzzle/ });
  expect(screen.getByRole('status')).toHaveTextContent('72 games found');
  fireEvent.click(screen.getByRole('button', { name: 'View all 72 results' }));
  expect(mocks.navigate).toHaveBeenCalledWith({ to: '/games/category/$slug', params: { slug: 'puzzle' }, search: { q: 'jigswa' } });
  view.unmount(); expect(worker?.terminate).toHaveBeenCalled();
});

it('Games opens a preview directly and shows recoverable worker errors', async () => {
  render(<GamesQuickSearch open onOpenChange={vi.fn()} triggerRef={createRef()} />);
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'racing' } });
  await waitFor(() => expect(SearchWorker.instances[0]?.postMessage).toHaveBeenCalled());
  const worker = SearchWorker.instances[0];
  worker?.onmessage?.({ data: { id: 1, total: 1, items: [{ slug: 'racing', title: 'Racing', category: 'Racing' }], error: null } });
  fireEvent.click(await screen.findByRole('option', { name: /Racing Racing/ }));
  expect(mocks.navigate).toHaveBeenCalledWith({ to: '/games/game/$slug', params: { slug: 'racing' } });
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'puzzle' } });
  await waitFor(() => expect(worker?.postMessage).toHaveBeenCalledTimes(2));
  worker?.onmessage?.({ data: { id: 2, total: 0, items: [], error: 'unavailable' } });
  await screen.findByText('Search is unavailable. Please try again.');
});

it('shared popup clears section recents, selects suggestions and ignores a superseded reply', async () => {
  localStorage.setItem('section-history', JSON.stringify(['Puzzle']));
  localStorage.setItem('library-recent-searches', JSON.stringify(['Science']));
  let resolveOld: ((result: { items: []; total: number }) => void) | undefined;
  const search = vi.fn((query: string) => query === 'old' ? new Promise<{ items: []; total: number }>(resolve => { resolveOld = resolve; }) : Promise.resolve({ items: [], total: 0 }));
  render(<SearchDialog open onOpenChange={vi.fn()} triggerRef={createRef()} title="Test search" placeholder="Search" inputLabel="Search"
    resultLabel="Games" historyKey="section-history" popular={['Racing']} search={search} onViewAll={vi.fn()} emptyHint="Try again." />);
  fireEvent.click(screen.getByRole('button', { name: /^Clear$/ }));
  expect(localStorage.getItem('section-history')).toBeNull();
  expect(localStorage.getItem('library-recent-searches')).not.toBeNull();
  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'ArrowDown' });
  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
  expect(screen.getByRole('combobox')).toHaveValue('Racing');
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'old' } });
  await waitFor(() => expect(search).toHaveBeenCalledWith('old'));
  fireEvent.change(screen.getByRole('combobox'), { target: { value: 'new' } });
  await screen.findByText(/No games found for “new”/);
  resolveOld?.({ items: [], total: 99 });
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('new'));
  fireEvent.click(screen.getByRole('button', { name: 'Clear quick search' }));
  expect(screen.getByRole('combobox')).toHaveValue('');
  expect(screen.getByRole('combobox')).toHaveFocus();
});
