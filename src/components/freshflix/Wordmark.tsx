import { LiveBrand } from "@/components/shared/live-brand";

/** Fresh TV brand: text name with the pulsing live dot. */
export function Wordmark({ className = "" }: { className?: string }) {
  return <LiveBrand name="FRESH TV" className={className} />;
}
