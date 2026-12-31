import { createServerFn } from "@tanstack/react-start";
import { reelplexiId, reelplexiInput } from "./reelplexi";

export const reelplexiList = createServerFn({ method: "GET" }).inputValidator(reelplexiInput).handler(async ({ data }) => {
  const { listReelplexi } = await import("./reelplexi.server");
  return listReelplexi(data);
});
export const reelplexiDetail = createServerFn({ method: "GET" }).inputValidator(reelplexiId).handler(async ({ data }) => {
  const { detailReelplexi } = await import("./reelplexi.server");
  return detailReelplexi(data.id);
});
export const reelplexiPlay = createServerFn({ method: "POST" }).inputValidator(reelplexiId).handler(async ({ data }) => {
  const { playReelplexi } = await import("./reelplexi.server");
  return playReelplexi(data.id);
});
export const reelplexiDownload = createServerFn({ method: "POST" }).inputValidator(reelplexiId).handler(async ({ data }) => {
  const { downloadReelplexi } = await import("./reelplexi.server");
  return downloadReelplexi(data.id);
});
