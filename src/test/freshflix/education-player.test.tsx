import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EducationPlayer } from "@/components/freshflix/EducationPlayer";
import type { EducationVideo } from "@/lib/freshflix/educational-videos";

vi.mock("@/components/freshflix/MoviePlayer", () => ({
  default: ({ src, title, youtube, onError, onSlowLoadingChange }: { src: string; title: string; youtube?: boolean; onError: () => void; onSlowLoadingChange?: (slow: boolean) => void }) =>
    <video title={title} src={src} data-youtube={String(youtube)} onError={onError} onWaiting={() => onSlowLoadingChange?.(true)} onPlaying={() => onSlowLoadingChange?.(false)} />,
}));

const video = { id: "abcdefghijk", title: "Fractions", description: "", curriculum: [] } as unknown as EducationVideo;

describe("lesson player matches the movie player's states", () => {
  it("starts on its own in the shared player without a Play tap", async () => {
    render(<EducationPlayer video={video} />);
    const player = await screen.findByTitle("Fractions");
    expect(player).toHaveAttribute("src", "https://www.youtube.com/watch?v=abcdefghijk");
    expect(player).toHaveAttribute("data-youtube", "true");
    expect(screen.queryByRole("button", { name: "Play Video" })).not.toBeInTheDocument();
  });

  it("offers retry, cancel and YouTube when the connection is slow", async () => {
    render(<EducationPlayer video={video} />);
    fireEvent.waiting(await screen.findByTitle("Fractions"));
    expect(screen.getByRole("status")).toHaveTextContent("Connection seems slow");
    expect(screen.getByRole("button", { name: "Retry Playback" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open directly on YouTube" })).toHaveAttribute("href", "https://www.youtube.com/watch?v=abcdefghijk");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play Video" })).toBeInTheDocument();
  });

  it("clears the slow-connection notice once the lesson plays", async () => {
    render(<EducationPlayer video={video} />);
    const player = await screen.findByTitle("Fractions");
    fireEvent.waiting(player);
    fireEvent.playing(player);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows the failure screen and plays again on Try again", async () => {
    render(<EducationPlayer video={video} />);
    fireEvent.error(await screen.findByTitle("Fractions"));
    expect(screen.getByRole("alert")).toHaveTextContent("Playback failed");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByTitle("Fractions")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("a stopped player does not float on its own page", () => {
  it("closes only the dock that belongs to the given page", async () => {
    const { attachVideo, closePageDock, peekDock } = await import("@/lib/freshflix/video-dock");
    attachVideo({ kind: "movie", src: "https://www.youtube.com/watch?v=abcdefghijk", title: "Fractions", youtube: true, onError: vi.fn() },
      document.createElement("div"), "/freshflix/lesson/abcdefghijk", "/freshflix/lesson/abcdefghijk");
    closePageDock("/freshflix/lesson/other");
    expect(peekDock()).not.toBeNull();
    closePageDock("/freshflix/lesson/abcdefghijk");
    expect(peekDock()).toBeNull();
  });
});
