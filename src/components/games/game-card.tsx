import { Link } from "@tanstack/react-router";
import { Gamepad2 } from "lucide-react";

import { coverFillsCard, type CatalogGameSummary } from "@/lib/games/catalog-shared";
import { useNearViewport } from "@/lib/games/near-viewport";
import { useGameCover } from "./game-cover";

// Cards this early in a list sit at the top of the screen, so their covers are requested
// straight away; the rest wait until they are scrolled near.
const IMMEDIATE_CARDS = 6;

type GameCardProps = {
  game: CatalogGameSummary;
  index: number;
  /** Set where the picture area is not the cover's 4:3 shape, so the blurred fill shows. */
  backdrop?: boolean;
};

export function GameCard({ game, index, backdrop = false }: GameCardProps) {
  const { src, onError } = useGameCover(game.thumbnail);
  const [imageRef, near] = useNearViewport<HTMLDivElement>(index < IMMEDIATE_CARDS);
  const hasImage = Boolean(src);
  // The blurred copy only shows around a cover that does not fill its card; drawing it
  // behind every card makes scrolling stutter on low-cost phones.
  const showBackdrop = backdrop || !coverFillsCard(game.thumbnail);

  return (
    <Link
      to="/games/game/$slug"
      params={{ slug: game.slug }}
      className="portal-game-card"
      aria-label={game.title}
      data-testid={`game-card-${game.slug}`}
    >
      <div className="portal-game-card-image" ref={imageRef}>
        {hasImage ? near && (
          <>
            {showBackdrop && (
              <img
                className="portal-game-card-backdrop"
                src={src}
                alt=""
                aria-hidden="true"
                width={512}
                height={384}
                loading={index === 0 ? "eager" : "lazy"}
                decoding="async"
                onError={onError}
              />
            )}
            <img
              className="portal-game-card-foreground"
              src={src}
              alt={game.title}
              width={512}
              height={384}
              loading={index === 0 ? "eager" : "lazy"}
              fetchPriority={index === 0 ? "high" : "auto"}
              decoding="async"
              onError={onError}
            />
          </>
        ) : (
          <Gamepad2 aria-hidden="true" size={42} />
        )}
        <span className="portal-game-card-play">Play now</span>
      </div>
      <div className="fresh-card-caption"><strong>{game.title}</strong>
      <span className="portal-game-card-category">{game.category}</span></div>
    </Link>
  );
}
