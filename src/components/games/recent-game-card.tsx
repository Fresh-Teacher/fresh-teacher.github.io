import { Trash2 } from "lucide-react";
import type { CatalogGameSummary } from "@/lib/games/catalog-shared";
import { GameCard } from "./game-card";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";

export function RecentGameCard({ game, index, onRemove }: {
  game: CatalogGameSummary; index: number; onRemove: (slug: string) => void;
}) {
  return <div className="fresh-recent-card">
    <GameCard game={game} index={index} />
    <AlertDialog>
      <AlertDialogTrigger className="fresh-remove-recent" aria-label={`Remove ${game.title} from history`}
        title={`Remove ${game.title} from history`}><Trash2 size={16} aria-hidden="true" /></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Remove this game from history?</AlertDialogTitle>
          <AlertDialogDescription>This removes {game.title} from History and Continue playing. You cannot undo this removal, but playing the game again will add it back.</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => onRemove(game.slug)}>Remove game</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}