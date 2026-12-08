/** Shared decorative rhythm for playback, the minimised player and audio loading. */
export function EqualizerBars({ active = true, wide = false }: { active?: boolean; wide?: boolean }) {
 return <span className={`music-bars ${wide ? 'music-bars-wide' : 'music-bars-compact'} ${active ? 'is-active' : ''}`} aria-hidden="true">
  {Array.from({ length: wide ? 36 : 5 }, (_, index) => <span key={index} />)}
 </span>;
}