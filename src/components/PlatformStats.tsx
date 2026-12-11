import { useEffect, useRef, useState } from 'react';
import { Link, linkOptions, type LinkOptions } from '@tanstack/react-router';
import { Film, Globe2, Music2, Radio, Tv, Users, type LucideIcon } from 'lucide-react';
import { radioCatalogMetadata } from '@/lib/music/live-stations';

export type PlatformStat = { label: string; value: number; icon: LucideIcon; link: LinkOptions };
export function getRadioStats(totalTracks: number, totalArtists: number): readonly PlatformStat[] {
  return [
    { label: 'Radio Stations', value: radioCatalogMetadata.totalStations, icon: Radio, link: linkOptions({ to: '/radio/live' }) },
    { label: 'Songs', value: totalTracks, icon: Music2, link: linkOptions({ to: '/radio/artists', search: { letter: 'All', q: '', page: 1 } }) },
    { label: 'Musicians', value: totalArtists, icon: Users, link: linkOptions({ to: '/radio/artists', search: { letter: 'All', q: '', page: 1 } }) },
  ];
}
export const tvStatIcons = { channels: Tv, countries: Globe2, movies: Film };

/** One short count-up per mount; final totals remain available to assistive technology. */
export function PlatformStats({ name, stats }: { name: string; stats: readonly PlatformStat[] }) {
  const ref = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(1);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches || typeof IntersectionObserver === 'undefined') return;
    let frame = 0;
    let started = false;
    let start: number | undefined;
    setProgress(0);
    const tick = (now: number) => {
      start ??= now;
      const elapsed = Math.min((now - start) / 1600, 1);
      setProgress(1 - (1 - elapsed) ** 3);
      if (elapsed < 1) frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(entries => {
      if (!started && entries.some(entry => entry.isIntersecting)) {
        started = true;
        observer.disconnect();
        frame = requestAnimationFrame(tick);
      }
    }, { threshold: 0.2 });
    const stop = () => {
      if (motion.matches) { observer.disconnect(); cancelAnimationFrame(frame); setProgress(1); }
    };
    observer.observe(node);
    motion.addEventListener('change', stop);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); motion.removeEventListener('change', stop); };
  }, []);
  return <section ref={ref} className="platform-stats" aria-label={`${name} in numbers`}>
    <ul className="platform-stats-grid">
      {stats.map(({ label, value, icon: Icon, link }) => <li key={label}>
        <Link {...link} className="platform-stat" aria-label={`Browse ${label.toLowerCase()}`}>
          <Icon className="platform-stat-icon" aria-hidden="true" />
          <span className="platform-stat-value"><span aria-hidden="true" data-testid={`counter-${label}`}>{Math.round(value * progress).toLocaleString('en-US')}</span><span className="sr-only">{value.toLocaleString('en-US')}</span></span>
          <span className="platform-stat-label">{label}</span>
        </Link>
      </li>)}
    </ul>
  </section>;
}