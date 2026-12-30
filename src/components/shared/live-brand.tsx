/** Text brand used in the Fresh TV and Fresh Radio top bars: the name plus a pulsing red live dot. */
export function LiveBrand({ name, className = "" }: { name: string; className?: string }) {
  return (
    <span className={`live-brand ${className}`}>
      <span className="live-brand__dot" aria-hidden="true" />
      <span className="live-brand__name">{name}</span>
    </span>
  );
}
