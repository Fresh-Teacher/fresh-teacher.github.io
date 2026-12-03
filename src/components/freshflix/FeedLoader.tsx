import { LogoLoader } from "@/components/logo-loader";
import loadingLogo from "@/assets/freshflix/video-loading-mark.png.asset.json";

export function FeedLoader() {
  return (
    <div className="col-span-full flex min-h-28 w-full flex-col items-center justify-center gap-3 py-4">
      <LogoLoader label="Loading more movies…" imageSrc={loadingLogo.url} />
      <p aria-hidden="true" className="text-center text-sm font-medium text-muted-foreground">Loading more movies…</p>
    </div>
  );
}