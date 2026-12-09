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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture

- Keep the full class-compass-library live TV/radio experience, global audio provider and floating video dock at the shared root; playback must survive navigation between sections.

- Keep the Library floating install action in the shared root, hidden by the installation hook, and offset install surfaces by the bottom-navigation height; this avoids crowded headers and obscured prompts.

- Keep Fresh Teacher's Library and FreshFlix as separate top-level experiences sharing the TanStack root; their navigation, themes, metadata, and data providers intentionally differ.
- Bundle catalogs but resolve static media from the external Assets repository at presentation boundaries; keep TMDB server-only so source stays lightweight without changing catalog or playback identities.
- Partition search by local movie/series identity before grouping by VJ; this prevents local TV entries from leaking into movie or remote-trailer filters.
- Namespace original-language local movie IDs separately from translations; identical title/year releases must retain distinct search and playback identities.
- Keep playback recovery and unavailable states inside the fixed video frame; this prevents notices from shifting the detail page.
- Enrich local movie catalogs offline using parsed public Mobifliks metadata followed by conservative TMDB matches; cache only public metadata, preserve release identities/streams, and report gaps rather than fabricate coverage.
- Expand compact TMDB image paths at the catalog presentation boundary and read local movie details without upstream metadata requests; remote discovery/trailer titles retain their existing API path.
- Resolve baked movie artwork through the source-URL manifest and shared remote-media helper; offline baking is a publishing workflow for the external Assets repository, not app-bundled media.
- Mount homepage shelves progressively and fetch extra shelves only at the scroll sentinel; this avoids downloading and rendering unseen catalog rows.
- Share poster sizing and remote-search thresholds in a browser-safe policy module; this keeps data-saving limits consistent and testable without altering server catalogs.
- Keep the series index grid paginated with full-catalog filtering; replacing each page bounds mounted images and hooks on low-memory phones.
- Read homepage recommendations cache-only on movie and TV details; direct visits must not fetch homepage shelves just for recommendations.
- Generate category slugs alongside the catalog summary; static category pages must stay synchronized with current catalog navigation.

## External GitHub Pages sync
- Register new Radio and TV entry routes in the production publishing configuration separately when importing them; protected configuration does not automatically adopt source route additions.
- Keep production-owned publishing tooling and workflows byte-for-byte during app sync, merging only the publishing commands into the incoming package manifest; this prevents source imports from breaking static deployment.
- Validate sync preservation with `scripts/sync_from_lovable.py` and its Python regression tests before pushing a review branch; deployment stays a separate manual action so importing code cannot replace the live website.
- Remote (TMDB) category pages return an empty page when movie data is unavailable; GitHub Pages prerenders every category without a TMDB key.
- FreshFlix reads bundled catalogs directly whenever the build targets github.io; static hosting has no server functions, and remote trailer shelves stay empty without a data origin.
