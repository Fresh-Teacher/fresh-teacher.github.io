import { createServerFn } from "@tanstack/react-start";
import * as catalog from "./movie-catalog";

export type { MediaKind, MediaCardData, MediaDetail } from "./movie-catalog";

type DataOf<F> = F extends (input: { data: infer I }) => unknown ? I : never;
// The catalog validates its own input; these wrappers only cross the network boundary.
const pass = <F,>() => (d: unknown) => d as DataOf<F>;

export const getHome = createServerFn({ method: "GET" }).handler(() => catalog.getHome());
export const getHomeMore = createServerFn({ method: "GET" }).handler(() => catalog.getHomeMore());
export const getExplorePage = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.getExplorePage>())
  .handler(({ data }) => catalog.getExplorePage({ data }));
export const getVjMoviesPage = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.getVjMoviesPage>())
  .handler(({ data }) => catalog.getVjMoviesPage({ data }));
export const getCategoryPage = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.getCategoryPage>())
  .handler(({ data }) => catalog.getCategoryPage({ data }));
export const searchMedia = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.searchMedia>())
  .handler(({ data }) => catalog.searchMedia({ data }));
export const getDetail = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.getDetail>())
  .handler(({ data }) => catalog.getDetail({ data }));
export const getLocalDetail = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.getLocalDetail>())
  .handler(({ data }) => catalog.getLocalDetail({ data }));
export const searchLocalCatalog = createServerFn({ method: "GET" })
  .inputValidator(pass<typeof catalog.searchLocalCatalog>())
  .handler(({ data }) => catalog.searchLocalCatalog({ data }));
export const getSeriesList = createServerFn({ method: "GET" }).handler(() => catalog.getSeriesList());
