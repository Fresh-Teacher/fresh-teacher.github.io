import { createFileRoute } from "@tanstack/react-router";
import { serveDocument } from "@/lib/test-document-serve";

// Same document as /api/public/test-document, with the file name in the path:
// Android app wrappers name a saved file from the address path and ignore the page's suggested name.
export const Route = createFileRoute("/api/public/test-document_/$name")({
  staticData: { sitemap: false },
  server: { handlers: { GET: serveDocument, HEAD: serveDocument } },
});
