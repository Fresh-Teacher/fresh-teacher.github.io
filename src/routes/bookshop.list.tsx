import { createFileRoute, redirect } from "@tanstack/react-router";

// Keep previously published bookmarks usable without retaining the removed form.
export const Route = createFileRoute("/bookshop/list")({
  staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/bookshop/shop", search: { page: 1 }, statusCode: 301 });
  },
});
