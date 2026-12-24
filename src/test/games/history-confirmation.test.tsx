import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { ClearHistoryButton } from "@/components/games/clear-history-button";
import { RecentGameCard } from "@/components/games/recent-game-card";
import { clearRecentGames, getRecentGames, recordRecentGame } from "@/lib/games/recent-games";

vi.mock("@/components/games/game-card", () => ({ GameCard: () => null }));
const game = { slug: "tetris", title: "Tetris", category: "Puzzle", thumbnail: null };
afterEach(() => { cleanup(); clearRecentGames(); });

describe("history confirmation", () => {
  it("requires confirmation before removing a game and preserves it on cancel", () => {
    const remove = vi.fn();
    render(<RecentGameCard game={game} index={0} onRemove={remove} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove Tetris from history" }));
    expect(remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Remove Tetris from history" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove game" }));
    expect(remove).toHaveBeenCalledExactlyOnceWith("tetris");
  });
  it("requires confirmation before clearing history and preserves it on cancel", () => {
    recordRecentGame(game);
    render(<ClearHistoryButton />);
    fireEvent.click(screen.getByRole("button", { name: "Clear history" }));
    expect(getRecentGames()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(getRecentGames()).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Clear history" }));
    fireEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Clear history" }));
    expect(getRecentGames()).toEqual([]);
  });
});