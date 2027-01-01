import { memo } from "react";
import { useMovieImage } from "@/hooks/freshflix/use-movie-image";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Film } from "lucide-react";
import type { MediaCardData } from "@/lib/freshflix/tmdb.functions";
import { badgeOf, cardVjOf } from "@/lib/freshflix/luganda-shared";
import { mediaKey, releaseSearch } from "@/lib/freshflix/media-browsing";
import { getCategoryBySlug, getCategorySlugByTitle } from "@/lib/freshflix/categories";
import { ShelfBrowseLink } from './ShelfBrowseLink';
import { posterSrcSet } from "@/lib/freshflix/data-saving";
import { ScrollableShelf } from '@/components/ScrollableShelf';

const SERIES_ROW_TITLE = "Luganda Series";
import { TranslatedLabel, VjThumbnailPill } from "@/components/freshflix/TranslatedLabel";

export const LandscapeCard = memo(function LandscapeCard({ m, grid = false }: { m: MediaCardData & { lessonId?: string }; grid?: boolean; priority?: boolean }) {
  const { src, loaded, imgRef, onLoad, onError } = useMovieImage(m);
  const luganda = { vj: m.kind === "movie" || m.id < 0 ? cardVjOf(m) : null };
  const inner = (
    <>
      <div className={`poster-frame ${m.lessonId ? "aspect-video" : "aspect-[2/3]"} ${src && !loaded ? "img-shimmer" : ""}`}>
        {src ? (
          <img key={src} ref={imgRef} src={src} srcSet={posterSrcSet(src)} sizes={grid ? "(min-width: 1280px) 352px, (min-width: 640px) calc((100vw - 104px) / 3), calc((100vw - 44px) / 2)" : "(min-width: 640px) 176px, calc((100vw - 56px) / 2)"} alt={m.title} loading="lazy" fetchPriority="auto" decoding="async" onLoad={onLoad} onError={onError} className={`h-full w-full ${m.lessonId ? 'object-cover' : 'object-contain'}`} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-3 text-center">
            <Film className="h-6 w-6 text-muted-foreground" />
            <span className="line-clamp-2 text-sm font-semibold text-foreground">{m.title}</span>
          </div>
        )}
        <VjThumbnailPill vj={luganda.vj} />
      </div>
      <p className={`mt-2 px-0.5 text-sm font-semibold text-foreground ${grid || m.lessonId ? "line-clamp-2" : "truncate"}`}>{m.title}</p>
      {m.lessonId ? <p className="mt-1 text-xs text-muted-foreground">Educational video</p> : <TranslatedLabel badge={badgeOf(m)} />}
    </>
  );
  const cls = grid ? "group block min-w-0 w-full" : "landscape-card group block shrink-0";
  return m.lessonId ? (
    <Link to="/tube/lesson/$id" preload={false} params={{ id: m.lessonId }} className={cls}>{inner}</Link>
  ) : m.kind === "tv" ? (
    <Link to="/freshflix/tv/$id" preload={false} params={{ id: String(m.id) }} className={cls}>{inner}</Link>
  ) : (
    <Link to="/freshflix/movie/$id" preload={false} params={{ id: String(m.id) }} search={releaseSearch(m, luganda.vj)} className={cls}>{inner}</Link>
  );
});

export const LandscapeRow = memo(function LandscapeRow({ title, items, priority = false, educationSlug }: { title: string; items: (MediaCardData & { lessonId?: string })[]; priority?: boolean; educationSlug?: string }) {
  if (!items.length) return null;
  const slug = getCategorySlugByTitle(title);
  const destination = educationSlug ? { education: educationSlug } : slug ? { category: slug } : title === SERIES_ROW_TITLE ? { series: true as const } : null;
  const count = slug ? getCategoryBySlug(slug)?.count : undefined;
  return (
    <section className="mt-8">
      <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 sm:px-10">
      <h2 className="min-w-0 font-display text-xl text-foreground">
        {educationSlug ? (
          <Link to="/tube/education/$slug" preload={false} params={{ slug: educationSlug }} search={{ q: '', page: 1 }} className="group/row inline-flex items-center gap-1 transition-colors hover:text-primary">
            {title}<ChevronRight className="h-5 w-5 text-primary" />
          </Link>
        ) : slug ? (
          <Link
            to="/freshflix/category/$slug"
            preload={false}
            params={{ slug }}
            className="group/row inline-flex items-center gap-1 transition-colors hover:text-primary"
          >
            {title}
            <ChevronRight className="h-5 w-5 text-primary transition-transform group-hover/row:translate-x-0.5" />
          </Link>
        ) : title === SERIES_ROW_TITLE ? (
          <Link to="/freshflix/series" preload={false} className="group/row inline-flex items-center gap-1 transition-colors hover:text-primary">
            {title}
            <ChevronRight className="h-5 w-5 text-primary transition-transform group-hover/row:translate-x-0.5" />
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1">{title}</span>
        )}
      </h2>
      {destination && <ShelfBrowseLink destination={destination} title={title} {...(count === undefined ? {} : { count })} />}
      </div>
      <ScrollableShelf title={title} className="landscape-row no-scrollbar flex gap-4 overflow-x-auto px-4 pb-2 sm:gap-3 sm:px-10">
        {items.map((m, i) => <LandscapeCard key={mediaKey(m)} m={m} priority={priority && i < 3} />)}
        {destination && <ShelfBrowseLink destination={destination} title={title} end {...(count === undefined ? {} : { count })} />}
      </ScrollableShelf>
    </section>
  );
});
