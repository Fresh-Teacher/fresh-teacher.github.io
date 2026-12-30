import { mediaKey } from "@/lib/freshflix/media-browsing";
import { freshflixHead } from "@/lib/freshflix/page-meta";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useWatchlist } from "@/hooks/freshflix/use-watchlist";
import { MediaCard } from "@/components/freshflix/MediaCard";
import { isVisibleMovieCard } from "@/lib/freshflix/catalog-visibility";

export const Route = createFileRoute("/freshflix/watchlist")({
  staticData: { sitemap: false },
  head: () => freshflixHead({ path: "/freshflix/watchlist", title: "My List — FreshFlix", description: "The movies and series you saved to watch later on FreshFlix.", noindex: true }),
  component: Watchlist,
});

function Watchlist() {
  const { items } = useWatchlist();
  const visible = items.filter(isVisibleMovieCard);
  return (
    <div className="px-5 pb-20 pt-28 sm:px-10">
      <h1 className="font-display text-4xl text-foreground">My List</h1>
      {items.length !== visible.length && <p className="mt-6 text-muted-foreground">Some saved titles are temporarily hidden while their provider is unavailable. They remain saved in your list.</p>}
      {visible.length === 0 ? (
        <p className="mt-6 text-muted-foreground">Nothing saved yet. <Link to="/freshflix" className="text-primary underline">Find something to watch</Link>.</p>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] [&>a]:w-full">
          {visible.map((m) => <MediaCard key={mediaKey(m)} m={m} />)}
        </div>
      )}
    </div>
  );
}
