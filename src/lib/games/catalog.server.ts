import { getRequest } from "@tanstack/react-start/server";

import { createCatalogReader } from "./catalog-reader";

type AssetBinding = {
  fetch: (input: Request) => Promise<Response>;
};

type RequestWithAssets = Request & {
  runtime?: {
    cloudflare?: {
      env?: {
        ASSETS?: AssetBinding;
      };
    };
  };
};

async function readStaticJson<T>(pathname: string): Promise<T | null> {
  const request = getRequest();
  const url = new URL(pathname, request.url);
  // The local SSR engine normalizes its request origin and drops the dev port.
  // Keep published requests on their original origin.
  if (import.meta.env.DEV && url.hostname === "localhost" && !url.port) {
    url.port = "8080";
  }
  const assets = (request as RequestWithAssets).runtime?.cloudflare?.env?.ASSETS;
  // Read deployed files through their asset binding. A public self-fetch can be
  // rejected by the preview's access gate before it reaches the static files.
  const response = assets
    ? await assets.fetch(new Request(url, { headers: { Accept: "application/json" } }))
    : await fetch(url, { headers: request.headers });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("The game catalog could not be read");
  return (await response.json()) as T;
}

export const { readCatalogPage, readCatalogManifest, readGamePage } = createCatalogReader(readStaticJson);
