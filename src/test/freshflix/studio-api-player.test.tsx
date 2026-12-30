import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiPlayer } from "@/studio/ApiPlayer";
import { api, ApiError } from "@/studio/api";

vi.mock("@/studio/api", async (original) => ({
  ...(await original<typeof import("@/studio/api")>()),
  api: vi.fn(),
}));

const movie = { kind: "movies", id: "123", title: "Demo title", note: "" } as const;
const requests = vi.mocked(api);
describe("Studio independent direct and provider tests", () => {
  beforeEach(() => {
    requests.mockReset();
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });
  it("reports direct failure without requesting an iframe until explicitly selected", async () => {
    requests.mockRejectedValueOnce(new Error("Stream unavailable"));
    requests.mockResolvedValueOnce({ player: "https://provider.example/embed/movie/123?token=test" });
    render(<ApiPlayer m={movie} close={() => {}} />);
    await screen.findByText("Stream unavailable");
    expect(requests).toHaveBeenCalledTimes(1);
    expect(screen.queryByTitle(movie.title)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Provider player" }));
    await waitFor(() => expect(screen.getByTitle(movie.title)).toBeInTheDocument());
    expect(requests).toHaveBeenCalledTimes(2);
    expect(requests.mock.calls[0]?.[0]).toContain("what=stream");
    expect(requests.mock.calls[1]?.[0]).toContain("what=player");
    expect(screen.getByText("Direct video: Stream unavailable")).toBeInTheDocument();
  });
  it("uses a direct video without requesting an iframe when a playable link is returned", async () => {
    requests.mockResolvedValueOnce({ url: "https://provider.example/demo.mp4", hls: false });
    render(<ApiPlayer m={movie} close={() => {}} />);
    await waitFor(() => expect(document.querySelector("video")?.src).toBe("https://provider.example/demo.mp4"));
    expect(requests).toHaveBeenCalledTimes(1);
    expect(screen.queryByTitle(movie.title)).not.toBeInTheDocument();
    const video=document.querySelector("video")!;
    expect(video.preload).toBe("metadata");
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    fireEvent.loadedMetadata(video);
    expect(screen.getByText(/Direct player ready/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"Play"}));
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(1);
  });
  it("retries only the selected provider method", async () => {
    requests.mockResolvedValueOnce({ url: "https://provider.example/demo.mp4", hls: false });
    requests.mockRejectedValueOnce(new Error("Provider player denied"));
    requests.mockResolvedValueOnce({ player: "https://provider.example/embed/movie/123?token=test" });
    render(<ApiPlayer m={movie} close={() => {}} />);
    await waitFor(() => expect(document.querySelector("video")?.src).toBe("https://provider.example/demo.mp4"));
    fireEvent.click(screen.getByRole("button", { name: "Provider player" }));
    await screen.findByText("Provider player denied");
    fireEvent.click(screen.getByRole("button", { name: "Retry selected player" }));
    await screen.findByTitle(movie.title);
    expect(requests.mock.calls[1]?.[0]).toContain("what=player");
    expect(requests.mock.calls[2]?.[0]).toContain("what=player");
  });
  it("does not try another playback method when the Studio session is expired", async () => {
    requests.mockRejectedValueOnce(new ApiError("Studio sign-in required.", 401));
    render(<ApiPlayer m={movie} close={() => {}} />);
    await screen.findByText("Studio sign-in required.");
    expect(requests).toHaveBeenCalledTimes(1);
  });
});
