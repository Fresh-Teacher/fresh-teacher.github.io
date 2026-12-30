import { LoaderCircle } from 'lucide-react';

/** Visible feedback at the append point, with a polite announcement for assistive technology. */
export function FeedLoading({ label = 'Loading more titles…' }: { label?: string }) {
  return <div role="status" aria-live="polite" className="feed-loading">
    <LoaderCircle aria-hidden="true" className="size-6 shrink-0 motion-safe:animate-spin" />
    <span>{label}</span>
  </div>;
}