import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { reelplexiId, reelplexiInput, reelplexiPlayInput } from "./reelplexi";

export const reelplexiList = createServerFn({ method: "GET" }).inputValidator(reelplexiInput).handler(async ({ data }) => {
  const { listReelplexi, reelplexiSite } = await import("./reelplexi.server");
  return listReelplexi(data, reelplexiSite(getRequestHeader));
});
export const reelplexiDetail = createServerFn({ method: "GET" }).inputValidator(reelplexiId).handler(async ({ data }) => {
  const { detailReelplexi, reelplexiSite } = await import("./reelplexi.server");
  return detailReelplexi(data.id, reelplexiSite(getRequestHeader));
});
export const reelplexiPlay = createServerFn({ method: "POST" }).inputValidator(reelplexiPlayInput).handler(async ({ data }) => {
  const { playReelplexi, reelplexiSite } = await import("./reelplexi.server");
  return playReelplexi(data.id, data.mode, { origin: reelplexiSite(getRequestHeader), agent: getRequestHeader("user-agent") ?? "" });
});
export const reelplexiDownload = createServerFn({ method: "POST" }).inputValidator(reelplexiId).handler(async ({ data }) => {
  const { downloadReelplexi, reelplexiSite } = await import("./reelplexi.server");
  return downloadReelplexi(data.id, reelplexiSite(getRequestHeader));
});
