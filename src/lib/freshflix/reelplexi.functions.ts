import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { reelplexiId, reelplexiInput, reelplexiPlayInput } from "./reelplexi";

export const reelplexiList = createServerFn({ method: "GET" }).inputValidator(reelplexiInput).handler(async ({ data }) => {
  const { listReelplexi } = await import("./reelplexi.server");
  return listReelplexi(data);
});
export const reelplexiDetail = createServerFn({ method: "GET" }).inputValidator(reelplexiId).handler(async ({ data }) => {
  const { detailReelplexi } = await import("./reelplexi.server");
  return detailReelplexi(data.id);
});
export const reelplexiPlay = createServerFn({ method: "POST" }).inputValidator(reelplexiPlayInput).handler(async ({ data }) => {
  const { playReelplexi } = await import("./reelplexi.server");
  return playReelplexi(data.id, data.mode, { origin: getRequestHeader("origin") ?? "", agent: getRequestHeader("user-agent") ?? "" });
});
export const reelplexiDownload = createServerFn({ method: "POST" }).inputValidator(reelplexiId).handler(async ({ data }) => {
  const { downloadReelplexi } = await import("./reelplexi.server");
  return downloadReelplexi(data.id);
});
