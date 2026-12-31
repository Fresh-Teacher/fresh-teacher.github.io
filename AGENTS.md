<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Imported application
- Preserve the repository application's routes, shared library/Fresh TV/radio shell, styles, and public catalogs; the user requested the app, not GitHub's page.
- Keep target TanStack and platform configuration versions unchanged when merging source dependencies, to retain hosting compatibility.
- Import immutable international station snapshots through real, size-bounded JSON modules instead of custom virtual Vite modules, because the preview SSR resolver does not support those virtual modules.
- Keep existing external media providers and public catalog endpoints; record unavailable provider credentials and publishing cutover separately from code import.

- Live TV and radio groupings (genre, continent) live in src/lib/live/continents.ts plus the cached shelf builders in live-tv.ts and live-stations.ts, so home shelves and filters share one definition.
- Selecting a TV channel pushes a history entry while filter typing replaces it, so Back behaves like a normal page change.

- Section theme resolution lives in src/lib/theme.ts; share defaults across bootstrap and navigation, and ignore effects from outgoing sections retained by router suspense so they cannot overwrite the incoming theme.
- Catalog append loading uses the shared FeedLoading status; keep it visible at the append point while requests are pending so scrolling does not appear stalled.
- Every download hands over an http/https address, never a blob: link or hidden download frame; Android WebView's system download manager crashes on blob addresses, and one link-based flow keeps browsers and wrappers consistent.
- Proxied library downloads use testDocumentDownloadUrl, which puts the file name in the address path (/api/public/test-document/<name>?url=…); named addresses return Content-Disposition attachment while plain preview addresses remain inline. Builds without a server (isStaticSite: GitHub Pages) skip that endpoint for reading, printing, covers and downloads alike and use the file's own address, stored copy first, because the endpoint is a 404 page there. Android names saved files from the path and ignores the download attribute, so a name in the query is saved as .bin.
- Movie downloads start in the same tab (no target=_blank); the provider sends files as attachments, so the page stays open.
- Lesson videos start playing after hydration like movies; the Play button remains only as the retry/fallback state.
- Movie download links use the currently selected catalog release and the original provider; never buffer whole movies in the browser or add an unrestricted media proxy.
- Live stations resolve as the `live-radio` artist built in src/lib/music/live-radio-artist.ts, and catalog reads treat any 4xx as a missing record, so station pages never depend on an on-disk artist file.
- Search pages include live stations and TV channels via searchStations/searchLiveTvChannels, ranked by src/lib/live/rank.ts, so search and the live directories share one match rule.
- Homepage number cards use the shared PlatformStats component with visibility-triggered, reduced-motion-aware animation; TV totals use compact catalog summaries rather than downloading full catalogs.
- Radio station artwork uses public catalog URLs; archive invalid foreign-project pointers outside src/public in .lovable/imported-asset-pointers so publishing never downloads them or deletes another project's assets. International catalogs use the bundled snapshot modules, not the archived pointers.
- Standalone media rewriting leaves absolute third-party asset URLs unchanged when no project pointer owns their path; provider sites can use the same URL shape.
- Verify GitHub Pages exports in an isolated copy without DEV_SERVER__PROJECT_PATH or LOVABLE_SANDBOX; preview-only prerender settings disable redirects and are not representative of GitHub Actions.
- Keep Radio entry pages and stats destinations in githubPagesPaths, including the sitemap-listed live directory; Pages has no SSR fallback for missing exported pages.

## Updated library merge
- Class card totals use the compact `src/data/class-resource-counts.json` index, regenerated with `bun scripts/build-class-resource-counts.ts` when the pinned catalog or integrated additions change; count filtered originals plus unique additions to match document pages without loading every catalog while browsing classes.
- Keep homepage collection covers in the shared shelf data and renderer, linking tertiary to its existing collection; this preserves identical shelf interactions without duplicating catalogs.
- Render the phone bookcase from the grouped shelf rows in src/data/homepage-shelves.ts, centred, and balanced wide shelves of up to six books from the same ordered catalog, switching with CSS at 600px; one catalog keeps class order identical in both.
- Keep document recency in the shared document-order helper and tag newly merged catalog additions with a relative library batch; older catalogs lack upload dates, so never infer dates from titles or provider URLs.
- Store document sort selection in URL search state and preserve it through search/detail navigation, so order survives refresh and return.
- Share top-bar presentation through WoodenTopBar slots while each section owns its menu, search and theme state; this prevents cross-catalog interactions.
- Initialize the library menu closed and close it on navigation or viewport-mode changes; opening must be a deliberate menu-button action.
- Keep the document proxy read-only and allow-listed by host and path (src/lib/test-document-proxy.ts), re-checking every redirect; it must never become an open proxy.
- When merging another copy of this app, keep this project's package.json, lockfile, src/start.ts, GitHub Pages scripts/workflow and local public/site-assets files, and leave out the other project's backend files and .env; its unused backend and foreign asset pointers do not belong here.
- Reference images that are not in this project's storage by absolute public URL constants rather than foreign-project pointer files, because the Pages export can only fetch pointers this project owns.

## Movie playback and card rows
- Mount available movie playback after hydration and retain the persistent video slot; this enables automatic playback without evaluating browser media during SSR.
- Offer movie quality choices only from provider-reported renditions; fixed-resolution MP4 files cannot supply additional quality levels.
- Use the shared ScrollableShelf for TV and radio card rows; native scrolling and resize-aware edge buttons keep desktop and touch navigation consistent.
- The sync workflow's "Checkout latest Lovable app" step names this project's own Git-synced repository as its source; the production repository keeps its own protected copy of the workflow.
- Flipbook side-arrow spacing is set in public/viewer-frame.css for the embedded reader and in src/styles.css for the pop-up viewer; the vendor script's inline offsets stack the first/last arrows onto the page-turn arrows.
- Lesson videos use the shared movie player with the same startup, slow-connection and failure states (EducationPlayer mirrors DetailPage), so YouTube lessons never need a separate player path.
- Player notices (slow connection, failure) render above the in-page video frame, and cancel/failure call closePageDock so a stopped video never floats on its own page; movies, series, lessons and live TV share this.
- The site is one installable app: a single manifest at /manifest.webmanifest with site-wide scope, linked from every section (src/lib/pwa-identity.ts); sections only theme the install UI and are reached through manifest shortcuts, because a section-scoped manifest drops users into the browser when they move between sections.
- Migrated documents, songs and pictures resolve to Cloudflare storage first by the migration's deterministic key (src/lib/cloudflare-documents.ts, src/lib/cloudflare-media.ts) and fall back to the original address silently; only collections the migration covered take the stored address (worldwide station and channel logos, not the Ugandan ones), so pages do not wait on copies that do not exist.

## R2 migration tooling
- Keep migration tooling isolated in scripts/r2-migration and manually dispatched GitHub workflows; credentials belong only in Actions secrets, and upload/thumbnail object keys must match the app resolvers.

## Fresh Games

- GitHub Pages exports enable VITE_ADSENSE_STATIC_HEAD to emit the shared publisher tag directly in the root head; other builds retain hostname-guarded loading, and legal-page exclusions remain intact, so crawlers see the code without editor impressions.
- Fresh Games is the fourth app section, mounted under /games (src/routes/games*.tsx, src/components/games, src/lib/games, src/styles/games) with its public files under public/fresh-games; namespacing keeps its routes, catalog data and fonts from colliding with the Library's.
- Game catalog reads go through createCatalogReader (src/lib/games/catalog-reader.ts): server functions read the files through the asset binding, and github.io builds read the same files from the browser, since Pages has no server.
- Section stylesheets load from src/styles.css, and Fresh Games' design tokens are scoped to html[data-app="games"]; section layouts switch off every other local stylesheet, so a stylesheet imported from a component would be muted.
- Fresh Games keeps its own data-theme switch and never takes the shared dark class (src/lib/theme.ts), so its imported look does not depend on another section's theme choice.


- Fresh Games shares the compact category path list between sitemap and bounded Pages exports; only exported landing pages enter that sitemap, because GitHub Pages returns 404 for unexported game URLs.

- Library, Radio and Games quick search share src/components/navigation/search-dialog.tsx for presentation and keyboard behavior; section adapters own catalog reads and navigation so the experience stays consistent without mixing catalogs.

## Independent Entertainment sections
- Keep /music, /radio, /freshflix, /tv, /tube and /games in separate section layouts with catalog-only search adapters and theme keys; keep shared audio mounted in __root so navigation does not stop playback. Legacy media addresses redirect permanently to their canonical section.

## Bookshop
- The free Library at /library is the default entrance (/ redirects there, by owner request); Bookshop lives under /bookshop, preserving catalog isolation.
- Bookshop is the owner's schoolbook-finder app, imported and run as a marketplace: routes in src/routes/bookshop*.tsx, code in src/lib/bookshop, page styles in src/styles/bookshop, files under public/bookshop. The namespace stops its /about, /shop and image paths colliding with the Library's.
- Bookshop pages inline their captured stylesheet, so it leaves with the page; section.css holds its tokens and shop-only parts. src/components/bookshop/bookshop-shell.tsx supplies the shared WoodenTopBar and SiteFooter with Bookshop title, menu, search and links, so pages carry no header or footer of their own. The section is always light and shows no chat bubble, since enquiries go to sellers.
- Browse and detail pages read static JSON shards in the browser (ssr: false), never on the server, to keep the 29,000-item catalog out of server memory.
- Bookshop sellers live in src/lib/bookshop/sellers.ts; scripts/build-bookshop-sellers.py writes seller ids, similar offers and per-seller pages into the catalog JSON, so browsing by seller never loads the whole catalog. Rerun it after catalog changes.
- Bookshop listings and item pages reuse the Library's document-gallery.css and .document-* styles through src/components/bookshop/book-catalog.tsx and product-detail.tsx, so both sections keep one card design.
- List Bookshop's fixed pages in githubPagesPaths; book details use the Pages app shell rather than exporting tens of thousands of HTML pages.

- Bookshop reuses LibraryHomepage with a section adapter and shared homepage-bookcase.css; only its class destinations, glass shelf and omitted Library-only introduction/advert differ, so entrance assets and gestures cannot drift.

- This repository carries the production publishing files itself (deploy-pages.yml, update-studio-site.yml, Pages scripts); Pages deploys stay manual, and the Studio updater skips quietly when the fresh-tv-studio branch is absent, so pushes from Lovable never fail or change the live site by themselves.
