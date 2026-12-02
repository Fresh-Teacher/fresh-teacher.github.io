import { QueryClient, dehydrate, hydrate } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: false,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
    // Catalog DTOs are JSON-safe; a string also satisfies Router's strict serialization types.
    dehydrate: () => ({ queryCache: JSON.stringify(dehydrate(queryClient)) }),
    hydrate: (state) => { hydrate(queryClient, JSON.parse(state.queryCache)); },
  });

  return router;
};
