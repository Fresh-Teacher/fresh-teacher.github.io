import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DetailPage } from '@/components/freshflix/DetailPage';
import type { MediaDetail } from '@/lib/freshflix/tmdb.functions';
vi.mock('@tanstack/react-router', () => ({ Link: () => null }));
vi.mock('@/components/freshflix/AdSenseBanner', () => ({ AdSenseBanner: () => null }));
vi.mock('@/lib/freshflix/video-dock', () => ({ useDockItem: () => null }));
afterEach(cleanup);
const base: MediaDetail = { id: 1, kind: 'movie', title: 'Sample Film', year: '2026', poster: null, backdrop: null, rating: 0, overview: '', genres: [], cast: [], similar: [], runtime: '', tagline: '', trailerKey: null };
it('downloads the selected VJ release rather than the first stream', async () => {
  const streams = [{ vj: 'VJ Junior', href: 'https://example.com/junior.mp4' }, { vj: 'VJ Emmy', href: 'https://example.com/emmy.mp4' }];
  const view = render(<DetailPage d={{ ...base, streams }} rows={[]} selectedVj="vj-emmy" />);
  expect(screen.getByRole('link', { name: 'Download Movie' })).toHaveAttribute('href', streams[1]?.href);
  expect(screen.getByRole('link', { name: 'Download Movie' })).not.toHaveAttribute('target');
  expect(screen.queryByText(/Save Video/)).toBeNull();
  view.rerender(<DetailPage d={{ ...base, streams }} rows={[]} selectedVj="vj-junior" />);
  await waitFor(() => expect(screen.getByRole('link', { name: 'Download Movie' })).toHaveAttribute('href', streams[0]?.href));
});
it('does not promise a download when no movie source exists', () => {
  render(<DetailPage d={base} rows={[]} />);
  expect(screen.getByRole('button', { name: 'Download unavailable' })).toBeDisabled();
});
it('uses the real MKV extension for the selected file download', () => {
  render(<DetailPage d={{ ...base, streams: [{ vj: 'VJ Junior', href: 'https://example.com/film.mkv' }] }} rows={[]} />);
  expect(screen.getByRole('link', { name: 'Download Movie' })).toHaveAttribute('download', 'Sample Film (VJ Junior).mkv');
});
it('offers YouTube watching rather than a fake MP4 download for a YouTube movie', () => {
  render(<DetailPage d={{ ...base, streamsTranslated: false, streams: [{ vj: '', href: 'https://www.youtube.com/watch?v=N502hwrSqPs' }] }} rows={[]} />);
  expect(screen.queryByRole('link', { name: 'Download Movie' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Watch on YouTube' })).toHaveAttribute('href', 'https://www.youtube.com/watch?v=N502hwrSqPs');
});
