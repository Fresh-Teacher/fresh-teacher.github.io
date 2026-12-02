import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for /freshflix instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/freshflix");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
  it("matches /freshflix/category/$slug for genre and VJ category pages", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/freshflix/category/action-movies").at(-1)?.routeId).toBe("/freshflix/category/$slug");
    expect(router.matchRoutes("/freshflix/category/vj-junior").at(-1)?.routeId).toBe("/freshflix/category/$slug");
  });

  it("keeps the Library home on / and Freshflix home on /freshflix", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/").at(-1)?.routeId).toBe("/");
    expect(router.matchRoutes("/freshflix").at(-1)?.routeId).toBe("/freshflix/");
    expect(router.matchRoutes("/freshflix/movie/550").at(-1)?.routeId).toBe("/freshflix/movie/$id");
  });
});
