import { Trash2 } from "lucide-react";
import { clearRecentGames } from "@/lib/games/recent-games";
import { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from "@/components/ui/alert-dialog";

export function ClearHistoryButton() {
  return <AlertDialog>
    <AlertDialogTrigger className="fresh-browse-button" aria-label="Clear history" title="Clear history">
      <Trash2 size={20} aria-hidden="true" />
    </AlertDialogTrigger>
    <AlertDialogContent>
      <AlertDialogHeader><AlertDialogTitle>Clear your game history?</AlertDialogTitle>
        <AlertDialogDescription>This removes all games from History and Continue playing. You cannot undo this action. Playing a game again will add it back.</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction onClick={clearRecentGames}>Clear history</AlertDialogAction></AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>;
}