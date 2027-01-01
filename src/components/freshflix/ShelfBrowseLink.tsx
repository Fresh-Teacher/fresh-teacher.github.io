import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';

type Destination = { category: string } | { education: string } | { series: true } | { reelplexi: string };

/** Both invitations lead to the same complete collection; never use the shelf length as its total. */
export function ShelfBrowseLink({ destination, title, count, end = false }: {
  destination: Destination; title: string; count?: number; end?: boolean;
}) {
  const className = end
    ? 'landscape-card group flex shrink-0 flex-col text-primary'
    : 'inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-border bg-card px-3 text-sm font-semibold text-primary hover:bg-secondary';
  const label = <>See all{count !== undefined ? ` (${count.toLocaleString('en-US')})` : ''}</>;
  const children = end ? <>
    <div className="flex aspect-[2/3] flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card px-3 text-center group-hover:bg-secondary">
      <ChevronRight className="size-9" aria-hidden="true" /><span className="font-semibold">{label}</span>
      <span className="text-sm text-muted-foreground">{title}</span>
    </div>
    <span className="mt-2 text-sm font-semibold">Browse the full collection</span>
  </> : <>{label}<ChevronRight className="size-4" aria-hidden="true" /></>;
  const props = { className, children, preload: false as const, 'aria-label': `See all ${title}${end ? ' — full collection' : ''}` };
  if ('category' in destination) return <Link {...props} to="/freshflix/category/$slug" params={{ slug: destination.category }} search={{ page: 1 }} />;
  if ('education' in destination) return <Link {...props} to="/tube/education/$slug" params={{ slug: destination.education }} search={{ q: '', page: 1 }} />;
  if ('reelplexi' in destination) return <Link {...props} to="/freshflix/reelplexi" search={destination.reelplexi ? { q: destination.reelplexi } : {}} />;
  return <Link {...props} to="/freshflix/series" />;
}