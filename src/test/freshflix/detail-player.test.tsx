import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
// Retained archive behavior is tested independently of the live outage catalog.
// catalog-visibility/imported-catalog tests exercise the real imported-only mode.
vi.mock("@/lib/freshflix/catalog-visibility", () => ({
  MAASOKULUTIMBE_ONLY: false,
  visibleMovieSources: <T,>(archived: readonly T[], imported: readonly T[]) => [...archived, ...imported],
}));
vi.mock("@/data/freshflix/maasokulutimbe-movies.json", () => ({ default: { translated: [], original: [] } }));
vi.mock("@/data/freshflix/catalog-summary.json", async () => {
  const { buildCatalogSummary } = await import("@/lib/freshflix/luganda-movies");
  return { default: buildCatalogSummary() };
});

import type { ReactNode } from "react";
import { DetailPage } from "@/components/freshflix/DetailPage";
import { LandscapeCard } from "@/components/freshflix/LandscapeCard";
import { MediaCard } from "@/components/freshflix/MediaCard";
import type { MediaDetail } from "@/lib/freshflix/tmdb.functions";
import { findLugandaStreams } from "@/lib/freshflix/luganda-movies";

vi.mock("@tanstack/react-router", () => ({
  ClientOnly: ({ children }: { children: ReactNode }) => children,
  useLocation: ({ select }: { select: (location: { pathname: string; searchStr: string }) => unknown }) => select({ pathname: '/freshflix/movie/1', searchStr: '' }),
  Link: ({ children, className }: { children: ReactNode; className?: string }) => (
    <a className={className}>{children}</a>
  ),
}));

vi.mock("@/components/freshflix/MoviePlayer", () => ({
  default: ({ src, title, onError, onSlowLoadingChange }: { src: string; title: string; onError: () => void; onSlowLoadingChange?: (slow: boolean) => void }) =>
    <video title={title} src={src} onError={onError} onWaiting={() => onSlowLoadingChange?.(true)} onPlaying={() => onSlowLoadingChange?.(false)} />,
}));

// Detail DTOs now arrive enriched by the catalog; fixtures must supply the same streams/card fields.
const detail = (over: Partial<MediaDetail> = {}): MediaDetail => {
  const streams = findLugandaStreams(over.title ?? "Sample Film", over.year ?? "2026");
  return ({
  id: 1,
  kind: "movie",
  title: "Sample Film",
  poster: null,
  backdrop: null,
  year: "2026",
  rating: 7,
  overview: "An overview.",
  genres: [],
  runtime: "120 min",
  tagline: "",
  trailerKey: null,
  cast: [],
  similar: [],
  ...(streams.length ? { streams, badge: "translated" as const, cardVj: streams[0]?.vj ?? null } : {}),
  ...over,
});
};

describe("Unavailable playback", () => {
  it("says the title is not yet available when Play Movie is clicked", async () => {
    render(<DetailPage d={detail()} rows={[]} />);

    await userEvent.click(screen.getByRole("button", { name: /play movie/i }));

    await userEvent.click(screen.getByRole("button", { name: "Request Movie" }));
    const request = new URL(screen.getByRole("link", { name: /WhatsApp/ }).getAttribute("href") ?? "");
    expect(request.pathname).toBe("/256786812837");
    expect(request.searchParams.get("text")).toBe("Hello, the movie called Sample Film (2026) is not yet available on FreshFlix. Please add it.");
    expect(screen.getByRole("link", { name: /Email/ })).toHaveAttribute("href", expect.stringContaining("mailto:freshteacheruganda256@gmail.com"));
    expect(screen.getByRole("link", { name: /Phone call/ })).toHaveAttribute("href", "tel:+256750687790");
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("hides the trailer button when no trailer exists", () => {
    render(<DetailPage d={detail()} rows={[]} />);
    expect(screen.queryByRole("button", { name: /watch trailer/i })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Play Movie" })).toBeInTheDocument();
  });

  it("plays the trailer when one exists", async () => {
    render(<DetailPage d={detail({ trailerKey: "abc123" })} rows={[]} />);

    await userEvent.click(screen.getByRole("button", { name: /watch trailer/i }));

    expect(await screen.findByTitle("Sample Film trailer")).toHaveAttribute(
      "src",
      "https://www.youtube.com/watch?v=abc123",
    );
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("offers the selected trailer request when YouTube reports it unavailable", async () => {
    render(<DetailPage d={detail({ trailerKey: "abc123" })} rows={[]} />);
    await userEvent.click(screen.getByRole("button", { name: /watch trailer/i }));
    fireEvent.error(await screen.findByTitle("Sample Film trailer"));
    const fallback = screen.getByRole("link", { name: "Watch Trailer on YouTube" });
    expect(fallback).toHaveAttribute("href", "https://www.youtube.com/watch?v=abc123");
    expect(fallback).toHaveAttribute("target", "_blank");
    expect(fallback).toHaveAttribute("rel", "noopener noreferrer");
    const url = new URL(screen.getByRole("link", { name: "Request Trailer" }).getAttribute("href") ?? "");
    expect(url.searchParams.get("text")).toBe("Hello, the trailer called Sample Film is missing on FreshFlix. Please add it.");
  });

  it("keeps the same trailer mounted while offering delayed help and when playback resumes", async () => {
    render(<DetailPage d={detail({ trailerKey: "abc123" })} rows={[]} />);
    await userEvent.click(screen.getByRole("button", { name: /watch trailer/i }));
    const video = await screen.findByTitle("Sample Film trailer");
    fireEvent.waiting(video);
    const directLink = screen.getByRole("link", { name: "Open directly on YouTube" });
    expect(directLink).toHaveAttribute("href", "https://www.youtube.com/watch?v=abc123");
    expect(directLink).toHaveAttribute("target", "_blank");
    expect(directLink).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByTitle("Sample Film trailer")).toBe(video);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.playing(video);
    expect(screen.queryByRole("link", { name: "Open directly on YouTube" })).not.toBeInTheDocument();
    expect(screen.getByTitle("Sample Film trailer")).toBe(video);
  });

  it("allows requesting a missing movie while its available trailer is playing", async () => {
    render(<DetailPage d={detail({ trailerKey: "abc123" })} rows={[]} />);
    await userEvent.click(screen.getByRole("button", { name: /watch trailer/i }));
    await userEvent.click(screen.getByRole("button", { name: /play movie/i }));
    await userEvent.click(screen.getByRole("button", { name: "Request Movie" }));
    const url = new URL(screen.getByRole("link", { name: /WhatsApp/ }).getAttribute("href") ?? "");
    expect(url.pathname).toBe("/256786812837");
    expect(url.searchParams.get("text")).toBe("Hello, the movie called Sample Film (2026) is not yet available on FreshFlix. Please add it.");
  });
});

describe("Luganda movie playback", () => {
  it('offers the full YouTube movie directly when embedded playback fails', async () => {
    render(<DetailPage d={detail({ streamsTranslated: false, streams: [{ vj: '', href: 'https://www.youtube.com/watch?v=N502hwrSqPs' }] })} rows={[]} />);
    fireEvent.error(await screen.findByTitle('Sample Film'));
    expect(screen.getByRole('alert')).toHaveTextContent('YouTube could not play this movie here');
    expect(screen.getByRole('link', { name: 'Open movie on YouTube' })).toHaveAttribute('href', 'https://www.youtube.com/watch?v=N502hwrSqPs');
    expect(screen.queryByRole('link', { name: 'Download Movie' })).not.toBeInTheDocument();
  });
  it('explains unsupported MKV playback without claiming the movie is missing', async () => {
    render(<DetailPage d={detail({ streams: [{ vj: 'VJ Junior', href: 'https://example.com/movie.mkv' }] })} rows={[]} />);
    fireEvent.error(await screen.findByTitle('Sample Film (VJ Junior)'));
    expect(screen.getByRole('alert')).toHaveTextContent('Your browser may not support');
    expect(screen.getByRole('link', { name: 'Download Movie' })).toHaveAttribute('href', 'https://example.com/movie.mkv');
  });
  it("can cancel and retry a slow movie without losing the selected stream", async () => {
    render(<DetailPage d={detail({ title: "Dr. Dolittle 2", year: "2001" })} rows={[]} />);
    const video = await screen.findByTitle("Dr. Dolittle 2 (VJ Emmy)");
    fireEvent.waiting(video);
    await userEvent.click(screen.getByRole("button", { name: "Retry Playback" }));
    const retried = await screen.findByTitle("Dr. Dolittle 2 (VJ Emmy)");
    expect(retried).not.toBe(video);
    expect(retried).toHaveAttribute("src", findLugandaStreams("Dr. Dolittle 2", "2001")[0]?.href);
    fireEvent.waiting(retried);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByTitle("Dr. Dolittle 2 (VJ Emmy)")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /play movie/i }));
    expect(await screen.findByTitle("Dr. Dolittle 2 (VJ Emmy)")).toHaveAttribute("src", findLugandaStreams("Dr. Dolittle 2", "2001")[0]?.href);
  });
  it("retains the already loaded cover when playback starts and is retried", async () => {
    render(<DetailPage d={detail({ title: "Dr. Dolittle 2", year: "2001", backdrop: "https://example.com/cover.jpg" })} rows={[]} />);
    const cover = screen.getByAltText("Dr. Dolittle 2");
    fireEvent.load(cover);
    const video = await screen.findByTitle("Dr. Dolittle 2 (VJ Emmy)");
    expect(screen.getByAltText("Dr. Dolittle 2")).toBe(cover);
    fireEvent.error(video);
    await userEvent.click(screen.getByRole("button", { name: "Retry Playback" }));
    await screen.findByTitle("Dr. Dolittle 2 (VJ Emmy)");
    expect(screen.getByAltText("Dr. Dolittle 2")).toBe(cover);
  });
  it("automatically loads the selected VJ Emmy cut from a shared link", async () => {
    render(<DetailPage d={detail({ title: "Evil Dead Rise", year: "2023" })} rows={[]} selectedVj="vj-emmy" />);
    expect(await screen.findByTitle("Evil Dead Rise (VJ Emmy)")).toHaveAttribute("src", findLugandaStreams("Evil Dead Rise", "2023")[1]?.href);
  });
  it("retries a failed movie without reloading the page", async () => {
    render(<DetailPage d={detail({ title: "Dr. Dolittle 2", year: "2001" })} rows={[]} />);
    fireEvent.error(await screen.findByTitle("Dr. Dolittle 2 (VJ Emmy)"));
    await userEvent.click(screen.getByRole("button", { name: "Retry Playback" }));
    expect(await screen.findByTitle("Dr. Dolittle 2 (VJ Emmy)")).toHaveAttribute("src", findLugandaStreams("Dr. Dolittle 2", "2001")[0]?.href);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
  it("retries the trailer instead of switching to the movie", async () => {
    render(<DetailPage d={detail({ trailerKey: "abc123" })} rows={[]} />);
    await userEvent.click(screen.getByRole("button", { name: /watch trailer/i }));
    fireEvent.error(await screen.findByTitle("Sample Film trailer"));
    await userEvent.click(screen.getByRole("button", { name: "Retry Playback" }));
    expect(await screen.findByTitle("Sample Film trailer")).toHaveAttribute("src", "https://www.youtube.com/watch?v=abc123");
  });
  it("updates the share selection when a translator is switched", async () => {
    const onVjChange = vi.fn();
    render(<DetailPage d={detail({ title: "Evil Dead Rise", year: "2023" })} rows={[]} onVjChange={onVjChange} />);
    await userEvent.click(screen.getByRole("button", { name: "VJ Emmy" }));
    expect(onVjChange).toHaveBeenCalledWith("vj-emmy");
    expect(await screen.findByTitle("Evil Dead Rise (VJ Emmy)")).toHaveAttribute("src", findLugandaStreams("Evil Dead Rise", "2023")[1]?.href);
  });
  it("switches the automatically playing translation without pressing Play Movie", async () => {
    render(<DetailPage d={detail({ title: "Evil Dead Rise", year: "2023" })} rows={[]} selectedVj="vj-emmy" />);
    await userEvent.click(screen.getByRole("button", { name: "VJ Junior" }));
    expect(await screen.findByTitle("Evil Dead Rise (VJ Junior)")).toHaveAttribute("src", findLugandaStreams("Evil Dead Rise", "2023")[0]?.href);
  });
  it.each([
    { title: "xXx: Return of Xander Cage", year: "2017", vj: "VJ Ice P" },
    { title: "Pacific Rim", year: "2013", vj: "VJ Ice P" },
  ])("attempts the stored external stream for $title before offering a request", async ({ title, year, vj }) => {
    const stream = findLugandaStreams(title, year)[0];
    expect(stream?.href).toContain("https://mobifliks.info/downloadmp4.php?file=luganda/");
    render(<DetailPage d={detail({ title, year })} rows={[]} />);
    const video = await screen.findByTitle(`${title} (${vj})`);
    expect(video).toHaveAttribute("src", stream?.href);
    expect(screen.queryByRole("button", { name: "Request Movie" })).not.toBeInTheDocument();
    fireEvent.error(video);
    await userEvent.click(screen.getByRole("button", { name: "Request Movie" }));
    const url = new URL(screen.getByRole("link", { name: /WhatsApp/ }).getAttribute("href") ?? "");
    expect(url.searchParams.get("text")).toBe(`Hello, the movie called ${title} (${year}) is not yet available on FreshFlix. Please add it.`);
  });
  it("offers a movie request when an existing stream fails", async () => {
    render(<DetailPage d={detail({ title: "Dr. Dolittle 2", year: "2001" })} rows={[]} />);
    fireEvent.error(await screen.findByTitle("Dr. Dolittle 2 (VJ Emmy)"));
    await userEvent.click(screen.getByRole("button", { name: "Request Movie" }));
    const url = new URL(screen.getByRole("link", { name: /WhatsApp/ }).getAttribute("href") ?? "");
    expect(url.searchParams.get("text")).toBe("Hello, the movie called Dr. Dolittle 2 (2001) is not yet available on FreshFlix. Please add it.");
  });
  it("matches a Luganda translated movie by title and year and streams the mp4", async () => {
    render(<DetailPage d={detail({ title: "Dr. Dolittle 2", year: "2001" })} rows={[]} />);

    expect(screen.getByText(/Luganda • VJ Emmy/i)).toBeInTheDocument();


    const video = await screen.findByTitle("Dr. Dolittle 2 (VJ Emmy)");
    expect(video.tagName).toBe("VIDEO");
    expect(video).toHaveAttribute("src", expect.stringContaining(".mp4"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("does not mismatch a remake from a different decade", () => {
    expect(findLugandaStreams("Dr. Dolittle 2", "2024")).toHaveLength(0);
  });

  it("allows switching between multiple VJs when available", async () => {
    render(<DetailPage d={detail({ title: "Evil Dead Rise", year: "2023" })} rows={[]} />);

    expect(await screen.findByTitle("Evil Dead Rise (VJ Junior)")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "VJ Emmy" }));
    expect(await screen.findByTitle("Evil Dead Rise (VJ Emmy)")).toBeInTheDocument();
  });

  it("matches subtitle-extended and multi-part Luganda titles cleanly", () => {
    expect(findLugandaStreams("Puss in Boots: The Last Wish", "2022")[0]?.vj).toBe("VJ Kevo");
    const gotg = findLugandaStreams("Guardians of the Galaxy Vol. 3", "2023");
    expect(gotg.map((s) => s.vj)).toEqual(["VJ Junior · Part 1", "VJ Junior · Part 2"]);
  });

  it("keeps Translated below the title and puts the VJ pill inside the thumbnail on translated cards", () => {
    const { rerender } = render(
      <LandscapeCard m={detail({ title: "Dr. Dolittle 2", year: "2001" })} />,
    );
    const label = screen.getByText("Translated");
    expect(label).toBeInTheDocument();
    expect(label.closest(".poster-frame")).toBeNull();
    const pill = screen.getByText("VJ Emmy");
    expect(pill).toHaveClass("vj-pill");
    expect(pill.closest(".poster-frame")).not.toBeNull();

    rerender(
      <LandscapeCard
        m={detail({ title: "Unknown Film", year: "2026", lugandaVj: "Luganda Translated" })}
      />,
    );
    expect(screen.getByText("Translated")).toBeInTheDocument();
    expect(document.querySelector(".vj-pill")).toBeNull();

    rerender(<LandscapeCard m={detail({ title: "Upcoming Cinema Release", year: "2026" })} />);
    expect(screen.queryByText(/^Translated/i)).not.toBeInTheDocument();
    expect(document.querySelector(".vj-pill")).toBeNull();
  });

  it("keeps Translated below the title and puts the VJ pill inside the thumbnail on vertical poster cards", () => {
    render(<MediaCard m={detail({ title: "Dr. Dolittle 2", year: "2001" })} />);
    const label = screen.getByText("Translated");
    expect(label).toBeInTheDocument();
    expect(label.closest(".poster-frame")).toBeNull();
    const pill = screen.getByText("VJ Emmy");
    expect(pill).toHaveClass("vj-pill");
    expect(pill.closest(".poster-frame")).not.toBeNull();
  });
});
