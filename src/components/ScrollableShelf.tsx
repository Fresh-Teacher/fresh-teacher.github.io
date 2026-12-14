import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

/** Native touch scrolling with explicit, independently tracked desktop controls. */
export function ScrollableShelf({ title, className, children }: { title: string; className: string; children: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const id = useId();
  const [edges, setEdges] = useState({ previous: false, next: false });
  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    const update = () => setEdges({ previous: node.scrollLeft > 2, next: node.scrollLeft + node.clientWidth < node.scrollWidth - 2 });
    update();
    node.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    observer?.observe(node);
    for (const child of node.children) observer?.observe(child);
    return () => { node.removeEventListener('scroll', update); window.removeEventListener('resize', update); observer?.disconnect(); };
  }, [children]);
  const scroll = (direction: number) => {
    const node = rail.current;
    if (!node) return;
    node.scrollBy({ left: direction * node.clientWidth * 0.8, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  };
  const control = 'absolute top-1/2 z-10 size-11 -translate-y-1/2 rounded-full border-border bg-background text-foreground shadow-md [&_svg]:size-6';
  return <div className="relative min-w-0">
    <div ref={rail} id={id} className={className} tabIndex={0} role="region" aria-label={title}
      onKeyDown={event => {
        if (event.target !== event.currentTarget || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
        event.preventDefault(); scroll(event.key === 'ArrowLeft' ? -1 : 1);
      }}>{children}</div>
    {(edges.previous || edges.next) && <>
      <Button type="button" variant="outline" size="icon" className={`${control} left-1 sm:left-2`} disabled={!edges.previous} aria-label={`Previous ${title}`} title={`Previous ${title}`} aria-controls={id} onClick={() => scroll(-1)}><ChevronLeft aria-hidden="true" /></Button>
      <Button type="button" variant="outline" size="icon" className={`${control} right-1 sm:right-2`} disabled={!edges.next} aria-label={`More ${title}`} title={`More ${title}`} aria-controls={id} onClick={() => scroll(1)}><ChevronRight aria-hidden="true" /></Button>
    </>}
  </div>;
}