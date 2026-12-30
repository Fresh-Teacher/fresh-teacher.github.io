import { createFileRoute } from "@tanstack/react-router";
import { serveDocument } from "@/lib/test-document-serve";

export const Route = createFileRoute("/api/public/test-document")({
  staticData: { sitemap: false },
  server: { handlers: { GET: serveDocument, HEAD: serveDocument } },
});
