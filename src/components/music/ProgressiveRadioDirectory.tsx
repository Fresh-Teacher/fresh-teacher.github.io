import { useEffect, useRef, useState } from 'react';
import { FeedLoading } from '@/components/feed-loading';
import type { MusicTrack } from '@/lib/music/types';
import { StationCards } from './LiveStations';

const PAGE = 24;

/** Append small batches near the viewport without loading off-screen artwork eagerly. */
export function ProgressiveRadioDirectory({ stations }: { stations: MusicTrack[] }) {
  const [limit, setLimit] = useState(PAGE);
  const sentinel = useRef<HTMLDivElement>(null);
  const hasMore = limit < stations.length;
  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasMore || typeof IntersectionObserver === 'undefined') return;
    let advanced = false;
    const observer = new IntersectionObserver(entries => {
      if (advanced || !entries.some(entry => entry.isIntersecting)) return;
      advanced = true;
      observer.disconnect();
      setLimit(count => Math.min(count + PAGE, stations.length));
    }, { rootMargin: '300px 0px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [limit, hasMore, stations.length]);

  return <>
    <StationCards stations={stations.slice(0, limit)} />
    {hasMore && <div ref={sentinel} className="live-radio-more"><FeedLoading label="Loading more stations…" /></div>}
  </>;
}