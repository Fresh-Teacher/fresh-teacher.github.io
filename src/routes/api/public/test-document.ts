import { createFileRoute } from "@tanstack/react-router";
import { documentResponseHeaders, isPreviewProxyTarget } from "@/lib/test-document-proxy";

// Public, read-only, allow-listed files: static copies of the site on other origins may read them.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS', 'Access-Control-Allow-Headers': 'Range', 'Access-Control-Expose-Headers': 'Content-Disposition, Content-Length, Content-Range, Accept-Ranges, Content-Type' };
function withCors(response: Response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(CORS)) headers.set(name, value);
  return new Response(response.body, { status: response.status, headers });
}

async function serveDocument({ request }: { request: Request }) {
  return withCors(await proxyDocument(request));
}

async function proxyDocument(request: Request) {
        // Streams public library PDFs from allow-listed hosts only; never an open proxy.
        let target = new URL(request.url).searchParams.get("url") ?? "";
        if (!isPreviewProxyTarget(target)) return new Response("Document not allowed", { status: 400 });
        const source = target;
        const range = request.headers.get("Range");
        try {
          let upstream: Response | undefined;
          for (let hop = 0; hop < 4; hop++) {
            upstream = await fetch(target, { redirect: "manual", headers: range ? { Range: range } : {}, signal: AbortSignal.timeout(20000) });
            const location = upstream.headers.get("Location");
            if (upstream.status < 300 || upstream.status >= 400 || !location) break;
            const next = new URL(location, target);
            // Every redirect must satisfy the same host and document-path allowlist.
            if (!isPreviewProxyTarget(next.toString())) {
              await upstream.body?.cancel();
              return new Response("Document redirect not allowed", { status: 502 });
            }
            await upstream.body?.cancel();
            target = next.toString();
            upstream = undefined;
          }
          if (!upstream || (!upstream.ok && upstream.status !== 206)) {
            return new Response("Document unavailable", { status: 502 });
          }
          const headers = documentResponseHeaders(source, upstream.headers, target);
          const type = upstream.headers.get('content-type') ?? '';
          if (/text\/html|application\/(?:json|javascript)/i.test(type)) {
            await upstream.body?.cancel();
            return new Response('The library returned a web page instead of a document. Open the original source.', { status: 502 });
          }
          if (request.method === 'HEAD') {
            await upstream.body?.cancel();
            return new Response(null, { status: upstream.status, headers });
          }
          return new Response(upstream.body, { status: upstream.status, headers });
        } catch {
          return new Response("Document unavailable", { status: 502 });
        }
}

export const Route = createFileRoute("/api/public/test-document")({
  staticData: { sitemap: false },
  server: { handlers: { GET: serveDocument, HEAD: serveDocument, OPTIONS: () => new Response(null, { status: 204, headers: CORS }) } },
});
