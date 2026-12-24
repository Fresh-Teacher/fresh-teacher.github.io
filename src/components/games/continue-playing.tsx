import { CONTINUE_PLAYING_LIMIT, removeRecentGame, useRecentGames } from "@/lib/games/recent-games";
import { GameCarousel } from "./catalog-showcase";
import { ClearHistoryButton } from "./clear-history-button";

export function ContinuePlaying() {
  const games = useRecentGames();
  if (!games.length) return <section className="fresh-carousel" aria-label="Continue playing">
    <div className="fresh-section-heading"><h2>Continue playing</h2></div>
    <div className="fresh-history-empty"><p>No games played yet. Open a game to find it here and in History.</p></div>
  </section>;
  return <GameCarousel title="Continue playing" items={games.slice(0, CONTINUE_PLAYING_LIMIT)}
    historyLink onRemove={removeRecentGame} headerAction={<ClearHistoryButton />} />;
}