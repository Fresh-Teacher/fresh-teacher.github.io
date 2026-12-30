import { isStoredDocumentUrl } from './cloudflare-documents';
import { documentResponseHeaders, isPreviewProxyTarget } from "./test-document-proxy";

/** Shared by the plain and the named document addresses; the name in a path is never trusted. */
export async function serveDocument({ request }: { request: Request }) {
        // Streams public library PDFs from allow-listed hosts only; never an open proxy.
        let target = new URL(request.url).searchParams.get("url") ?? "";
        if (!isPreviewProxyTarget(target) && !isStoredDocumentUrl(target)) return new Response("Document not allowed", { status: 400 });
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
            if (!isPreviewProxyTarget(next.toString()) && !isStoredDocumentUrl(next.toString())) {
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
          // Named addresses are downloads for every client; plain addresses stay inline for readers.
          // The cosmetic path name never selects a file or controls its MIME type.
          const path = new URL(request.url).pathname;
          let name = '';
          try { name = decodeURIComponent(path.split('/').pop() ?? ''); } catch { /* Invalid name. */ }
          if (path.startsWith('/api/public/test-document/') && name && !/[\\/\x00-\x1f]/.test(name)) {
            headers.set('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, char => `%${char.charCodeAt(0).toString(16)}`)}`);
          }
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
