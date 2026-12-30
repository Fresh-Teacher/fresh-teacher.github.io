import { LiveBrand } from "@/components/shared/live-brand";

/** FreshFlix brand: text name with the pulsing live dot. */
export function Wordmark({ className = "" }: { className?: string }) {
  return <LiveBrand name="FRESHFLIX" className={className} />;
}
