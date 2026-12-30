import { infiniteQueryOptions, type InfiniteData, type QueryClient } from "@tanstack/react-query";
import { getCategoryPage, getExplorePage } from "./movie-api";
import { AUTO_PAGE_LIMIT } from "./feed-config";

export { AUTO_PAGE_LIMIT, FEED_PAGE_SIZE, SCROLL_PREFETCH_MARGIN } from "./feed-config";
const MAX_PAGE = 500;

export function validateFeedSearch(search: Record<string, unknown>): { page?: number } {
  const value = Number(search["page"]);
  if (!Number.isFinite(value)) return { page: 1 };
  return { page: Math.max(1, Math.min(MAX_PAGE, Math.floor(value))) };
}

/** Automatic loading stops at page three; later pages always need a tap. */
export function canAutoLoadPage(firstPage: number, loadedPageCount: number): boolean {
  return firstPage + Math.max(0, loadedPageCount - 1) < AUTO_PAGE_LIMIT;
}

export const exploreQuery = infiniteQueryOptions({
  queryKey: ["explore-more"],
  queryFn: ({ pageParam }) => getExplorePage({ data: { page: pageParam } }),
  initialPageParam: 2,
  getNextPageParam: (last) => last.nextPage ?? undefined,
  staleTime: 600_000,
});

export const categoryQuery = (slug: string) =>
  infiniteQueryOptions({
    queryKey: ["category", slug],
    queryFn: ({ pageParam }) => getCategoryPage({ data: { slug, page: pageParam } }),
    initialPageParam: 1,
    getNextPageParam: (last) => last?.nextPage ?? undefined,
    staleTime: 600_000,
  });

type ExplorePage = Awaited<ReturnType<typeof getExplorePage>>;
type CategoryPage = Awaited<ReturnType<typeof getCategoryPage>>;

/** A shared or refreshed ?page= link restores every batch, not just its latest offset. */
export async function ensureExploreDepth(queryClient: QueryClient, requestedPage: number) {
  const depth = Math.max(1, requestedPage - 1);
  const cached = queryClient.getQueryData<InfiniteData<ExplorePage, number>>(exploreQuery.queryKey);
  if ((cached?.pages.length ?? 0) >= depth) return cached;
  return queryClient.fetchInfiniteQuery({ ...exploreQuery, pages: depth });
}

export async function ensureCategoryDepth(queryClient: QueryClient, slug: string, requestedPage: number) {
  const options = categoryQuery(slug);
  const cached = queryClient.getQueryData<InfiniteData<CategoryPage, number>>(options.queryKey);
  if ((cached?.pages.length ?? 0) >= requestedPage) return cached;
  return queryClient.fetchInfiniteQuery({ ...options, pages: requestedPage });
}
