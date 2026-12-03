import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SeriesPage } from '@/components/freshflix/SeriesPage';
import type { LugandaSeries } from '@/lib/freshflix/series-episodes';

vi.mock('@/components/freshflix/LandscapeCard', () => ({ LandscapeRow: () => null }));
vi.mock('@/components/freshflix/DetailPage', () => ({ preloadMoviePlayer: vi.fn() }));
afterEach(cleanup);

const show: LugandaSeries = {
  title: 'Unavailable series', slug: 'unavailable-series', vj: 'VJ Junior', thumbnail: null,
  template: '', seasons: [{ season: 1, episodes: 2 }],
};

it('does not allow playback or download when episode streams are missing', () => {
  render(<SeriesPage series={{ show, more: [], others: [] }} />);
  expect(screen.getByRole('button', { name: 'Watch season 1 episode 1' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Watch season 1 episode 2' })).toBeDisabled();
  expect(screen.queryByRole('link', { name: 'Download season 1 episode 1' })).toBeNull();
  expect(screen.queryByRole('link', { name: 'Download season 1 episode 2' })).toBeNull();
});

it('keeps verified episodes available without inventing missing exact URLs', () => {
  const partial = { ...show, seasons: [{ season: 1, episodes: 2, urls: ['https://example.com/episode-1.mp4'] }] };
  render(<SeriesPage series={{ show: partial, more: [], others: [] }} />);
  expect(screen.getByRole('button', { name: 'Watch season 1 episode 1' })).toBeEnabled();
  expect(screen.getByRole('link', { name: 'Download season 1 episode 1' })).toHaveAttribute('href', 'https://example.com/episode-1.mp4');
  expect(screen.getByRole('button', { name: 'Watch season 1 episode 2' })).toBeDisabled();
  expect(screen.queryByRole('link', { name: 'Download season 1 episode 2' })).toBeNull();
});