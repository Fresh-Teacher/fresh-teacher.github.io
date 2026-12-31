import { createServerFn } from "@tanstack/react-start";
import * as catalog from "./movie-catalog";
import { STUDIO_CATEGORY, getCategoryBySlug } from "./categories";
import { FEED_PAGE_SIZE } from "./feed-config";
import { isStudioMovie, studioCategory, studioDetail, studioFeed, studioRows, studioSearch, studioSeries, type FeedFilter } from "@/studio/server/public-movies";
import { arrangeCards, arrangeDetail, arrangeHome, hisListOff } from "@/studio/server/his";
import { isReelplexiMovie } from './reelplexi';
import { notFound } from '@tanstack/react-router';

export type { MediaKind, MediaCardData, MediaDetail } from "./movie-catalog";

type DataOf<F> = F extends (input: { data: infer I }) => unknown ? I : never;
// The catalog validates its own input; these wrappers only cross the network boundary.
const pass = <F,>() => (d: unknown) => d as DataOf<F>;

type Page = { items: catalog.MediaCardData[]; nextPage: number | null };
/** Studio and API movies fill the first pages of a list; the bundled list follows, page after page, unchanged in order. */
async function leading<T extends Page>(filter: FeedFilter, page: number, his: (page: number) => Promise<T>): Promise<T> {
  const lead = await studioFeed(filter, (page - 1) * FEED_PAGE_SIZE, FEED_PAGE_SIZE);
  const pages = Math.ceil(lead.total / FEED_PAGE_SIZE), off = await hisListOff();
  const own = await his(Math.max(1, page - pages));
  const total = (own as { total?: number | null }).total;
  const extra = typeof total === "number" ? { total: (off ? 0 : total) + lead.total } : {};
  if (page <= pages) return { ...own, ...extra, items: lead.items, nextPage: page < pages || !off ? page + 1 : null };
  if (off) return { ...own, ...extra, items: [], nextPage: null };
  return { ...own, ...extra, items: await arrangeCards(own.items), nextPage: own.nextPage && page < 500 ? page + 1 : null };
}

export const getHome = createServerFn({ method: "GET" }).handler(async () => {
  const { reelplexiShelf } = await import('./reelplexi.server');
  // API titles lead, then movies added in the Studio, then the bundled shelves.
  const [home, studio, lead, reelplexi] = await Promise.all([catalog.getHome(), studioRows(), studioFeed({ translated: true }, 0, 12), reelplexiShelf()]);
  // The page always opens with "Luganda Translated", so the newest titles lead there too.
  const first = home.rows.find((r) => r.title === "Luganda Translated"), rest = home.rows.filter((r) => r !== first);
  const top = first && lead.items.length ? [{ ...first, items: [...lead.items, ...first.items] }, ...studio] : [...studio, ...(first ? [first] : [])];
  return arrangeHome({ ...home, rows: [...(reelplexi.length ? [{ title: 'New from Reelplexi', items: reelplexi }] : []), ...top, ...rest] });
});
export const getHomeMore = createServerFn({ method: "GET" }).handler(async () => arrangeHome(await catalog.getHomeMore()));
export const getExplorePage = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.getExplorePage>())
  .handler(({ data }) => leading({ translated: true }, data.page, (page) => catalog.getExplorePage({ data: { page } })));
export const getVjMoviesPage = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.getVjMoviesPage>())
  .handler(async ({ data }) => {
    const limit = data.limit ?? 12;
    const lead = await studioFeed({ vj: data.vj }, data.offset, limit);
    const his = await catalog.getVjMoviesPage({ data: { ...data, offset: Math.max(0, data.offset - lead.total) } });
    const off = await hisListOff(), total = lead.total + (off ? 0 : his.total);
    if (data.offset < lead.total) {
      const next = Math.min(lead.total, data.offset + limit);
      return { items: lead.items, nextOffset: next < total ? next : null, total };
    }
    if (off) return { items: [], nextOffset: null, total };
    return { items: await arrangeCards(his.items), nextOffset: his.nextOffset === null ? null : his.nextOffset + lead.total, total };
  });
export const getCategoryPage = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.getCategoryPage>())
  .handler(async ({ data }) => {
    if (data.slug === STUDIO_CATEGORY.slug) return studioCategory(data.page);
    const source = getCategoryBySlug(data.slug)?.source;
    const filter: FeedFilter | null =
      source?.type === "luganda-all" ? { translated: true }
      : source?.type === "vj" ? { vj: source.vj }
      : source?.type === "luganda-genre" ? { translated: true, genreId: source.genreId }
      : source?.type === "non-translated" ? { translated: false, ...(source.genreId === null ? {} : { genreId: source.genreId }) }
      : null;
    if (filter) return leading(filter, data.page, async (page) => (await catalog.getCategoryPage({ data: { slug: data.slug, page } }))!);
    const found = await catalog.getCategoryPage({ data });
    return found && { ...found, items: await arrangeCards(found.items) };
  });
export const searchMedia = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.searchMedia>())
  .handler(async ({ data }) => {
    const { reelplexiShelf } = await import('./reelplexi.server');
    const [studio, found, reelplexi] = await Promise.all([studioSearch(data.q), catalog.searchMedia({ data }), reelplexiShelf(data.q)]);
    return [...reelplexi, ...studio, ...(await arrangeCards(found))];
  });
export const getDetail = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.getDetail>())
  .handler(async ({ data }) => {
    if (isReelplexiMovie(data.id)) {
      const { reelplexiDetail } = await import('./reelplexi.server');
      const detail = data.kind === 'movie' ? await reelplexiDetail(data.id) : null;
      if (!detail) throw notFound();
      return detail;
    }
    return isStudioMovie(data.id) ? studioDetail(data.id, data.kind) : arrangeDetail(await catalog.getDetail({ data }));
  });
export const getLocalDetail = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.getLocalDetail>())
  .handler(async ({ data }) => {
    if (isReelplexiMovie(data.id)) {
      const { reelplexiDetail } = await import('./reelplexi.server');
      const detail = await reelplexiDetail(data.id);
      if (!detail) throw notFound();
      return detail;
    }
    return isStudioMovie(data.id) ? studioDetail(data.id) : arrangeDetail(await catalog.getLocalDetail({ data }));
  });
export const searchLocalCatalog = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.searchLocalCatalog>())
  .handler(async ({ data }) => {
    const { reelplexiShelf } = await import('./reelplexi.server');
    const [studio, found, reelplexi] = await Promise.all([studioSearch(data.q), catalog.searchLocalCatalog({ data }), reelplexiShelf(data.q)]);
    return { ...found, cards: [...reelplexi, ...studio, ...(await arrangeCards(found.cards))] };
  });
export const getSeriesList = createServerFn({ method: "GET" }).handler(async () => {
  const [his, studio] = await Promise.all([catalog.getSeriesList(), studioSeries()]);
  return [...studio, ...(await arrangeCards(his))];
});
