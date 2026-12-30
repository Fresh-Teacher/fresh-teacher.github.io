import { Link } from "@tanstack/react-router";
import { memo } from "react";
import { useMovieImage } from "@/hooks/freshflix/use-movie-image";
import type { MediaCardData } from "@/lib/freshflix/tmdb.functions";
import { badgeOf, cardVjOf } from "@/lib/freshflix/luganda-shared";
import { mediaKey, releaseSearch } from "@/lib/freshflix/media-browsing";
import { TranslatedLabel, VjThumbnailPill } from "@/components/freshflix/TranslatedLabel";
import { posterSrcSet } from "@/lib/freshflix/data-saving";

export const MediaCard = memo(function MediaCard({ m }: { m: MediaCardData }) {
  const { src, loaded, imgRef, onLoad, onError } = useMovieImage(m);
  const luganda = { vj: m.kind === "movie" && badgeOf(m) !== "non-translated" ? cardVjOf(m) : null };
  const inner = (
    <>
      <div className={`poster-frame aspect-[2/3] ${src && !loaded ? "img-shimmer" : ""}`}>
        {src ? <img key={src} ref={imgRef} src={src} srcSet={posterSrcSet(src)} sizes="(min-width: 640px) 176px, calc((100vw - 56px) / 2)" alt={m.title} loading="lazy" decoding="async" onLoad={onLoad} onError={onError} className="h-full w-full object-contain" /> : <div className="flex h-full items-center justify-center p-3 text-center text-sm text-muted-foreground">{m.title}</div>}
        <span className="absolute left-2 top-2 rounded-full bg-background px-2 py-0.5 text-[10px] font-semibold uppercase text-primary">{m.kind === "tv" ? "Series" : "Film"}</span>
        <VjThumbnailPill vj={luganda.vj} />
      </div>
      <p className="mt-2 truncate px-0.5 text-sm font-semibold text-foreground">{m.title}</p>
      <TranslatedLabel badge={badgeOf(m)} />
    </>
  );
  return m.kind === "tv" ? (
    <Link to="/freshflix/tv/$id" preload={false} params={{ id: String(m.id) }} className="group block w-36 shrink-0 sm:w-44">{inner}</Link>
  ) : (
    <Link to="/freshflix/movie/$id" preload={false} params={{ id: String(m.id) }} search={releaseSearch(m, luganda.vj)} className="group block w-36 shrink-0 sm:w-44">{inner}</Link>
  );
});

export const Row = memo(function Row({ title, items }: { title: string; items: MediaCardData[] }) {
  if (!items.length) return null;
  return (
    <section className="mt-10">
      <h2 className="mb-4 px-5 font-display text-xl text-foreground sm:px-10">{title}</h2>
      <div className="no-scrollbar flex gap-4 overflow-x-auto px-5 pb-2 sm:px-10">
        {items.map((m) => <MediaCard key={mediaKey(m)} m={m} />)}
      </div>
    </section>
  );
});
