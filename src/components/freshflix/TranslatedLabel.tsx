import type { CardBadge } from "@/lib/freshflix/luganda-shared";

const BADGES: Record<CardBadge, { label: string; text: string; dot: string }> = {
  translated: { label: "Translated", text: "text-primary", dot: "bg-primary" },
  "non-translated": { label: "Non-Translated", text: "text-foreground/80", dot: "bg-foreground/70" },
  trailer: { label: "Trailer", text: "text-muted-foreground", dot: "bg-muted-foreground" },
};

export function TranslatedLabel({ badge }: { badge: CardBadge }) {
  const style = BADGES[badge];
  return (
    <p className={`mt-1 flex items-center gap-1.5 px-0.5 text-[11px] font-semibold leading-tight ${style.text}`}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`} />
      <span className="truncate">{style.label}</span>
    </p>
  );
}

export function VjThumbnailPill({ vj }: { vj: string | null }) {
  if (!vj) return null;
  return <span className="vj-pill truncate">{vj}</span>;
}
