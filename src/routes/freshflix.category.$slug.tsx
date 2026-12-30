import { freshflixHead } from "@/lib/freshflix/page-meta";
import { absoluteUrl } from "@/lib/site";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useInfiniteQuery, useSuspenseInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import type { CategoryDef } from "@/lib/freshflix/categories";
import { getCategoryBySlug, getSuggestedCategories } from "@/lib/freshflix/categories";
import { dedupeAppend, mediaKey } from "@/lib/freshflix/media-browsing";
import { LandscapeCard } from "@/components/freshflix/LandscapeCard";
import { FeedStatus, GridSkeleton, LoadMoreButton, LoadMoreError, useEmptyStreak, useScrollSentinel } from "@/components/freshflix/HomeInfiniteGrid";
import { FeedLoading } from "@/components/feed-loading";
import { AdSenseBanner } from "@/components/freshflix/AdSenseBanner";
import { jsonLd } from "@/lib/freshflix/seo";
import { canAutoLoadPage, categoryQuery, ensureCategoryDepth, validateFeedSearch } from "@/lib/freshflix/feed";

export const Route = createFileRoute("/freshflix/category/$slug")({
  staticData: { sitemap: true },
  validateSearch: validateFeedSearch,
  loaderDeps: ({ search }) => ({ page: search.page ?? 1 }),
  loader: async ({ params, context, deps }) => {
    const category = getCategoryBySlug(params.slug);
    if (!category) throw notFound();
    const data = await ensureCategoryDepth(context.queryClient, category.slug, deps.page);
    const first = data?.pages[0];
    if (!first) throw notFound();
    return {
      title: category.title,
      seoTitle: category.group === "vj" ? `${category.title} Luganda translated movies` : category.title,
      description: category.description,
      coverImage: first.items.find((m) => m.backdrop)?.backdrop ?? null,
    };
  },
  head: ({ loaderData, params }) => {
    const title = loaderData ? `${loaderData.seoTitle} — FreshFlix` : "Category — FreshFlix";
    const url = `/freshflix/category/${params.slug}`;
    const description =
      loaderData?.description ?? "Browse movies and TV shows by category on FreshFlix.";
    return {
      ...freshflixHead({ path: url, title, description, image: loaderData?.coverImage ?? null }),
      scripts: [{ type: "application/ld+json", children: jsonLd({ "@context": "https://schema.org", "@type": "CollectionPage", name: title, description, url: absoluteUrl(url) }) }],
    };
  },
  component: CategoryPage,
  errorComponent: ({ error }) => (
    <div className="px-4 py-28 text-center text-muted-foreground sm:px-10" role="alert">
      {error instanceof Error ? error.message : "Could not load this category."}
    </div>
  ),
  notFoundComponent: () => (
    <div className="px-4 py-28 text-center sm:px-10">
      <h1 className="font-display text-3xl text-foreground">Category not found</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Explore another category or head back to the home page.
      </p>
      <Link to="/freshflix" className="btn-primary mt-6">
        Back to Home
      </Link>
    </div>
  ),
});

function CategoryPage() {
  const { slug } = Route.useParams();
  const { page: requestedPage } = Route.useSearch();
  const page = requestedPage ?? 1;
  const navigate = Route.useNavigate();
  const category = getCategoryBySlug(slug);
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError } = useSuspenseInfiniteQuery(
    categoryQuery(category?.slug ?? slug),
  );

  const items = useMemo(
    () => dedupeAppend([], data.pages.flatMap((p) => p?.items ?? [])),
    [data],
  );

  const firstPage = data.pages[0];
  const total = firstPage?.total ?? category?.count ?? null;
  const emptyStreak = useEmptyStreak(data.pages.length, items.length);
  const autoLoad = canAutoLoadPage(1, data.pages.length);
  const loadedPage = data.pages.length;

  useEffect(() => {
    if (loadedPage > page) {
      void navigate({ search: (previous) => ({ ...previous, page: loadedPage }), replace: true, resetScroll: false });
    }
  }, [loadedPage, navigate, page]);

  // Backfill short first screens only during the three-page automatic allowance.
  useEffect(() => {
    if (autoLoad && !isFetchNextPageError && !isFetchingNextPage && hasNextPage && items.length < 8 && emptyStreak < 3) {
      void fetchNextPage();
    }
  }, [autoLoad, fetchNextPage, hasNextPage, isFetchingNextPage, items.length, emptyStreak, isFetchNextPageError]);

  const finished = !isFetchingNextPage && (!hasNextPage || (emptyStreak >= 3 && items.length < 8));
  const [showMore, setShowMore] = useState(false);
  useEffect(() => setShowMore(false), [slug]);
  const moreRef = useScrollSentinel(finished && !showMore, () => setShowMore(true));

  const sentinelRef = useScrollSentinel(autoLoad && Boolean(hasNextPage) && !isFetchingNextPage && !isFetchNextPageError, () => {
    void fetchNextPage();
  });

  const suggestions = useMemo(
    () => getSuggestedCategories(category?.slug ?? slug, 200),
    [category?.slug, slug],
  );

  if (!category) return null;

  return (
    <div className="px-4 pb-20 pt-24 sm:px-10">
      <Link
        to="/freshflix"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Home
      </Link>

      <header className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h1 className="font-display text-3xl text-foreground sm:text-5xl">{category.title}</h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-muted-foreground">{category.description}</p>
        </div>
        {total !== null && (
          <p className="text-xs font-medium text-muted-foreground">
            {total.toLocaleString()} titles
          </p>
        )}
      </header>

      <section className="mt-8" aria-label={`${category.title} titles`}>
        <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((m, i) => (
            <div key={mediaKey(m)} className="contents">
              {i === 8 && <div className="col-span-full"><AdSenseBanner key={slug} unit="catalog" /></div>}
              <div className="feed-cell min-w-0"><LandscapeCard m={m} grid /></div>
            </div>
          ))}
          {isFetchingNextPage && <GridSkeleton count={8} />}
        </div>
        {isFetchingNextPage && <FeedLoading />}
        {isFetchNextPageError && <LoadMoreError onRetry={() => void fetchNextPage()} />}
        {!isFetchNextPageError && hasNextPage && !finished && !autoLoad && (
          <LoadMoreButton loading={isFetchingNextPage} onClick={() => void fetchNextPage()} />
        )}
        <FeedStatus count={items.length} />
        {autoLoad && hasNextPage && !finished && <div ref={sentinelRef} className="h-10" aria-hidden="true" />}
      </section>

      {finished && (
        <p className="mt-6 border-t border-border pt-6 text-center text-sm text-muted-foreground" role="status">
          {items.length === 0
            ? "No titles here yet."
            : `Showing all ${items.length.toLocaleString()} ${items.length === 1 ? "title" : "titles"} in ${category.title}`}
        </p>
      )}
      {finished && !showMore && <div ref={moreRef} className="h-px" aria-hidden="true" />}
      {finished && showMore && (
        <ContinuationFeed key={category.slug} categories={suggestions} />
      )}
    </div>
  );
}

/** Only one continuation query is mounted at a time; another category requires a tap. */
function ContinuationFeed({ categories }: { categories: CategoryDef[] }) {
  const [index, setIndex] = useState(0);
  const category = categories[index];
  if (!category) return null;
  return (
    <ContinuationSection
      key={category.slug}
      category={category}
      onNext={index + 1 < categories.length ? () => setIndex((current) => current + 1) : null}
    />
  );
}

function ContinuationSection({
  category,
  onNext,
}: {
  category: CategoryDef;
  onNext: (() => void) | null;
}) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isPending, isError, isFetchNextPageError, refetch } =
    useInfiniteQuery(categoryQuery(category.slug));
  const [skipped, setSkipped] = useState(false);
  const items = useMemo(
    () => dedupeAppend([], data?.pages.flatMap((p) => p?.items ?? []) ?? []),
    [data],
  );
  const autoLoad = canAutoLoadPage(1, data?.pages.length ?? 0);
  const finished = skipped || (!isPending && !isError && !hasNextPage && !isFetchingNextPage);
  const sentinelRef = useScrollSentinel(
    !skipped && autoLoad && Boolean(hasNextPage) && !isFetchingNextPage && !isError,
    () => void fetchNextPage(),
  );

  return (
    <section className="mt-12 border-t border-border pt-8" aria-label={`${category.title} titles`}>
      <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
        <h2 className="truncate font-display text-2xl text-foreground">{category.title}</h2>
        <Link
          to="/freshflix/category/$slug"
          params={{ slug: category.slug }}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary"
        >
          Open <ChevronRight className="h-4 w-4" />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
        {items.map((m) => (
          <div key={mediaKey(m)} className="feed-cell min-w-0"><LandscapeCard m={m} grid /></div>
        ))}
        {(isPending || isFetchingNextPage) && <GridSkeleton count={8} />}
      </div>
      {(isPending || isFetchingNextPage) && <FeedLoading />}
      {!isPending && !isError && items.length === 0 && (
        <p className="text-sm text-muted-foreground">No titles here yet.</p>
      )}
      {isError && !skipped && (
        <div className="mt-4 flex flex-col items-center gap-2">
          <LoadMoreError onRetry={() => void (isFetchNextPageError ? fetchNextPage() : refetch())} />
          <button type="button" onClick={() => setSkipped(true)} className="text-xs text-muted-foreground hover:underline">
            Skip to next category
          </button>
        </div>
      )}
      {!isError && hasNextPage && !finished && !autoLoad && (
        <LoadMoreButton loading={isFetchingNextPage} onClick={() => void fetchNextPage()} />
      )}
      {finished && onNext && (
        <div className="mt-6 flex justify-center">
          <button type="button" onClick={onNext} className="btn-ghost">Browse another category</button>
        </div>
      )}
      {autoLoad && hasNextPage && !finished && <div ref={sentinelRef} className="h-10" aria-hidden="true" />}
    </section>
  );
}
