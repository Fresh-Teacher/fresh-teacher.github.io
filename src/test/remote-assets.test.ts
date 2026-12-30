import { describe, expect, it, vi } from "vitest";
// Archived series artwork remains restorable during the provider outage.
vi.mock("@/lib/freshflix/catalog-visibility", () => ({
  MAASOKULUTIMBE_ONLY: false,
  visibleMovieSources: <T,>(archived: readonly T[], imported: readonly T[]) => [...archived, ...imported],
}));
import { toRemoteAssetUrl } from "@/lib/remote-assets";
import { listLugandaSeries, seriesCard } from "@/lib/freshflix/luganda-series";

describe("External Assets repository", () => {
  it('resolves confirmed library images to Cloudflare', () => {
    expect(toRemoteAssetUrl('/local-media/05202c7a-1caf-4280-9631-fe59ca4f1e68/7c2eea45ca9862de.webp'))
      .toBe('https://pub-7b75faf17883423fb426cb533f205a42.r2.dev/media/05202c7a-1caf-4280-9631-fe59ca4f1e68/7c2eea45ca9862de.webp');
  });
  it("resolves media to the user-provided repository", () => {
    expect(toRemoteAssetUrl("/local-media/movies/poster.webp")).toBe("https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/movies/poster.webp");
  });
  it("leaves existing external image and playback URLs alone", () => {
    const stream = "https://mobifliks.info/downloadmp4.php?file=film.mp4";
    expect(toRemoteAssetUrl(stream)).toBe(stream);
    expect(toRemoteAssetUrl("https://image.tmdb.org/t/p/w185/poster.jpg")).toBe("https://image.tmdb.org/t/p/w185/poster.jpg");
  });
  it("does not resolve unsafe paths outside the media directory", () => {
    expect(toRemoteAssetUrl("/local-media/../private.txt")).toBe("/local-media/../private.txt");
    expect(toRemoteAssetUrl("/other/file.webp")).toBe("/other/file.webp");
  });
  it("resolves series detail and card artwork to the same external thumbnail", () => {
    const entry = listLugandaSeries().find(item => item.thumbnail?.includes("/local-media/series/"));
    if (!entry?.thumbnail) throw new Error("Missing series artwork");
    expect(entry.thumbnail.startsWith("https://raw.githubusercontent.com/Fresh-Teacher/Assets/main/public/local-media/series/")).toBe(true);
    expect(seriesCard(entry).poster).toBe(entry.thumbnail);
  });
});