import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { useImageSources } from '@/hooks/use-image-sources';

export interface FeaturedStation {
  id: string;
  title: string;
  logo: string;
  location: string;
  detail: string;
  scheduled: boolean;
  action: ReactNode;
  eyebrow?: string;
  metadata?: string;
  imageAlt?: string;
  imageSources?: string[];
}

function StationSlide({ station, label, backdrop }: { station: FeaturedStation; label: string; backdrop: boolean }) {
  const { src, imgRef, onError } = useImageSources(station.imageSources ?? (station.logo ? [station.logo] : []));
  return <>
    {backdrop ? <>
      {src && <img key={src} ref={imgRef} src={src} alt={station.imageAlt ?? `${station.title} artwork`} className="freshflix-featured-image" width={960} height={540} fetchPriority="high" decoding="async" referrerPolicy="no-referrer" onError={onError} />}
      <div className="freshflix-featured-shade" />
    </> : <>
    <div className="station-featured-glow" />
    <div className="station-featured-brand">
      {src ? <img key={src} ref={imgRef} src={src} alt={`${station.title} logo`} width={480} height={320} fetchPriority="high" decoding="async" referrerPolicy="no-referrer" onError={onError} />
        : <span className="station-featured-initials">{station.title.split(/\s+/).slice(0, 2).map(word => word[0]).join('')}</span>}
    </div>
    </>}
    <div className="freshflix-featured-copy">
      <p className="freshflix-featured-eyebrow">{station.eyebrow ?? `${label} · Uganda`}</p>
      <h1>{station.title}</h1>
      <p className="freshflix-featured-meta"><span>{station.metadata ?? `${station.scheduled ? 'Scheduled broadcast' : 'Live broadcast'} · ${station.location}`}</span></p>
      <p className="freshflix-featured-overview">{station.detail}</p>
      {station.action}
    </div>
  </>;
}

export function FeaturedStations({ stations, label, backdrop = false, itemLabel = 'station' }: { stations: FeaturedStation[]; label: string; backdrop?: boolean; itemLabel?: string }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const gesture = useRef<{ x: number; y: number; id: number } | null>(null);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    setPlaying(!preference.matches && !connection?.saveData);
    const changed = () => { if (preference.matches) setPlaying(false); };
    preference.addEventListener('change', changed);
    return () => preference.removeEventListener('change', changed);
  }, []);
  useEffect(() => {
    if (!playing || stations.length < 2) return;
    const timer = window.setInterval(() => setIndex(current => (current + 1) % stations.length), 7000);
    return () => window.clearInterval(timer);
  }, [playing, stations.length]);
  const station = stations[index % stations.length];
  if (!station) return null;
  const select = (next: number) => { setPlaying(false); setIndex((next + stations.length) % stations.length); };
  return <section className={`freshflix-featured ${backdrop ? 'content-featured' : 'station-featured'}`} aria-label={`Featured ${label}`} aria-roledescription="carousel" style={{ touchAction: 'pan-y pinch-zoom' }}
    onPointerDown={event => {
      if (!event.isPrimary || event.button !== 0 || (event.target as Element).closest('button, a')) return;
      gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }}
    onPointerUp={event => {
      const start = gesture.current;
      gesture.current = null;
      if (!start || start.id !== event.pointerId || stations.length < 2) return;
      const dx = event.clientX - start.x, dy = event.clientY - start.y;
      if (Math.abs(dx) >= 45 && Math.abs(dx) >= Math.abs(dy) * 1.5) select(index + (dx < 0 ? 1 : -1));
    }} onPointerCancel={() => { gesture.current = null; }} onDragStart={event => event.preventDefault()}>
    <StationSlide key={station.id} station={station} label={label} backdrop={backdrop} />
    {stations.length > 1 && <div className="freshflix-featured-controls">
      <div className="freshflix-featured-dots" aria-label={`Choose a featured ${itemLabel}`}>{stations.map((item, position) => <button key={item.id} type="button" aria-label={`Show ${item.title}`} aria-current={position === index % stations.length ? 'true' : undefined} onClick={() => select(position)} />)}</div>
      <div className="freshflix-featured-arrows">
        <button type="button" aria-label={`${playing ? 'Pause' : 'Play'} featured ${itemLabel}s`} onClick={() => setPlaying(current => !current)}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
        <button type="button" aria-label={`Previous featured ${itemLabel}`} onClick={() => select(index - 1)}><ChevronLeft size={20} /></button>
        <button type="button" aria-label={`Next featured ${itemLabel}`} onClick={() => select(index + 1)}><ChevronRight size={20} /></button>
      </div>
    </div>}
  </section>;
}