import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/radio/genres_/kadongo-kamu")({ staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({
      to: "/radio/mix/$mixId",
      params: { mixId: "kadongo-kamu" },
      search: { page: 1 },
      statusCode: 301,
    });
  },
});
