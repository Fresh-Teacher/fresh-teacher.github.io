import { createFileRoute } from "@tanstack/react-router";
import { handleStudio } from "@/studio/server";

const handle = ({ request }: { request: Request }) => handleStudio(request);
export const Route = createFileRoute("/api/public/studio/$")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: handle,
      HEAD: handle,
      POST: handle,
      PUT: handle,
      DELETE: handle,
      OPTIONS: handle,
    },
  },
});
