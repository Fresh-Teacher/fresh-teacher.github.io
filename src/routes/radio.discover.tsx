import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/radio/discover")({ staticData: { sitemap: false },
  beforeLoad: () => {
    throw redirect({ to: "/radio", statusCode: 301 });
  },
});
