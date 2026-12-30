import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/music/top10")({ staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/music", statusCode: 301 });
  },
});
