import logo from "@/assets/freshflix/freshflix-logo.png.asset.json";

/** FRESHFLIX brand mark: the red arc wordmark logo. */
export function Wordmark({ className = "h-8 sm:h-10" }: { className?: string }) {
  return (
    <span className={`freshflix-wordmark ${className}`}>
      <img
        src={logo.url}
        alt="FRESHFLIX"
        width={715}
        height={167}
        loading="eager"
        fetchPriority="high"
        className="h-full w-auto"
      />
    </span>
  );
}
