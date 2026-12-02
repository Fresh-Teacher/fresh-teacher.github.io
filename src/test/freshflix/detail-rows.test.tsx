import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { useDetailRows } from "@/hooks/freshflix/use-detail-rows";

const mocks = vi.hoisted(() => ({ getHome: vi.fn() }));
vi.mock("@/lib/freshflix/home-query", () => ({ homeQuery: { queryKey: ["home", 10], queryFn: mocks.getHome, staleTime: 600_000 } }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
const rows = [{ title: "VJ Junior", items: [] }];

function setup(client: QueryClient) {
  return renderHook(() => useDetailRows(), { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
}
describe("Cache-only detail recommendations", () => {
  it("never fetches homepage shelves on a cold movie or TV visit", async () => {
    const client = new QueryClient();
    const { result } = setup(client);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
    expect(result.current).toEqual([]);
    expect(client.isFetching()).toBe(0);
    expect(mocks.getHome).not.toHaveBeenCalled();
  });
  it("reuses even stale browsing shelves without triggering another download", async () => {
    const client = new QueryClient();
    client.setQueryData(["home", 10], { rows }, { updatedAt: 1 });
    const { result } = setup(client);
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); });
    expect(result.current).toEqual(rows);
    expect(mocks.getHome).not.toHaveBeenCalled();
  });
});