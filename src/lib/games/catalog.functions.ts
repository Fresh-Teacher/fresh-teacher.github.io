import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { readCatalogManifest, readCatalogPage, readGamePage } from "./catalog.server";

const collectionSchema = z.string().regex(/^(all|christmas|winter|category\/[a-z0-9-]+)$/);
const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

export const getCatalogPageFn = createServerFn({ method: "GET" })
  .inputValidator((input) =>
    z.object({ collection: collectionSchema, page: z.number().int().positive() }).parse(input),
  )
  .handler(({ data }) => readCatalogPage(data.collection, data.page));

export const getCatalogManifestFn = createServerFn({ method: "GET" })
  .handler(() => readCatalogManifest());

export const getGamePageFn = createServerFn({ method: "GET" })
  .inputValidator((input) => z.object({ slug: slugSchema }).parse(input))
  .handler(({ data }) => readGamePage(data.slug));
