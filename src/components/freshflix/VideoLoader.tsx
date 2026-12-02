import { LogoLoader, useLoadingIndicator } from "@/components/logo-loader";
import videoLogo from "@/assets/freshflix/video-loading-mark.png.asset.json";

export function VideoLoader({ loading = true }: { loading?: boolean }) {
  const visible = useLoadingIndicator(loading);
  if (!visible) return null;
  return (
    <div className="freshflix-video-loading pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
      <LogoLoader label="Loading video…" imageSrc={videoLogo.url} />
    </div>
  );
}