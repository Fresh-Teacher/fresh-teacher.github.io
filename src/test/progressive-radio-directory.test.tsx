import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ProgressiveRadioDirectory } from '@/components/music/ProgressiveRadioDirectory';
import type { MusicTrack } from '@/lib/music/types';

vi.mock('@/components/music/LiveStations', () => ({
  StationCards: ({ stations }: { stations: MusicTrack[] }) => <div>{stations.map(station => <article key={station.id}>{station.title}</article>)}</div>,
}));

const stations: MusicTrack[] = Array.from({ length: 53 }, (_, index) => ({ id: String(index), artistId: 'live-radio', title: `Station ${index}`, artist: 'Uganda', cover: '', audioUrl: 'https://example.com/live', kind: 'radio' }));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('automatic station scrolling', () => {
  function observer() {
    const callbacks: IntersectionObserverCallback[] = [];
    const disconnect = vi.fn();
    vi.stubGlobal('IntersectionObserver', class {
      constructor(callback: IntersectionObserverCallback) { callbacks.push(callback); }
      observe() {}
      disconnect = disconnect;
    });
    return {
      trigger: (isIntersecting: boolean) => {
        const callback = callbacks.at(-1);
        if (!callback) throw new Error('No active station observer');
        act(() => callback([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver));
      },
      callbacks,
      disconnect,
    };
  }
  it('appends 24 stations only when the next batch approaches, stopping at the end', () => {
    const watcher = observer();
    render(<ProgressiveRadioDirectory stations={stations} />);
    expect(screen.getAllByRole('article')).toHaveLength(24);
    watcher.trigger(false);
    expect(screen.getAllByRole('article')).toHaveLength(24);
    watcher.trigger(true);
    expect(screen.getAllByRole('article')).toHaveLength(48);
    watcher.trigger(true);
    expect(screen.getAllByRole('article')).toHaveLength(53);
    expect(screen.queryByRole('status')).toBeNull();
    expect(watcher.callbacks).toHaveLength(2);
  });
  it('ignores duplicate notifications from the same batch observer', () => {
    const watcher = observer();
    render(<ProgressiveRadioDirectory stations={stations} />);
    const callback = watcher.callbacks[0];
    if (!callback) throw new Error('Missing observer');
    act(() => {
      callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
      callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
    });
    expect(screen.getAllByRole('article')).toHaveLength(48);
  });
  it('resets to a small first batch when the directory filters change', () => {
    const watcher = observer();
    const view = render(<ProgressiveRadioDirectory key="Uganda" stations={stations} />);
    watcher.trigger(true);
    view.rerender(<ProgressiveRadioDirectory key="Kenya" stations={stations.slice(0, 30)} />);
    expect(screen.getAllByRole('article')).toHaveLength(24);
    watcher.trigger(true);
    expect(screen.getAllByRole('article')).toHaveLength(30);
    expect(screen.queryByRole('status')).toBeNull();
  });
});