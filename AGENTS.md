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
- Movie download links use the currently selected catalog release and the original provider; never buffer whole movies in the browser or add an unrestricted media proxy.
- Live stations resolve as the `live-radio` artist built in src/lib/music/live-radio-artist.ts, and catalog reads treat any 4xx as a missing record, so station pages never depend on an on-disk artist file.
- Search pages include live stations and TV channels via searchStations/searchLiveTvChannels, ranked by src/lib/live/rank.ts, so search and the live directories share one match rule.
- Homepage number cards use the shared PlatformStats component with visibility-triggered, reduced-motion-aware animation; TV totals use compact catalog summaries rather than downloading full catalogs.
- Radio station artwork uses public catalog URLs; archive invalid foreign-project pointers outside src/public in .lovable/imported-asset-pointers so publishing never downloads them or deletes another project's assets. International catalogs use the bundled snapshot modules, not the archived pointers.
- Standalone media rewriting leaves absolute third-party asset URLs unchanged when no project pointer owns their path; provider sites can use the same URL shape.
- Verify GitHub Pages exports in an isolated copy without DEV_SERVER__PROJECT_PATH or LOVABLE_SANDBOX; preview-only prerender settings disable redirects and are not representative of GitHub Actions.
- Keep Radio entry pages and stats destinations in githubPagesPaths, including the sitemap-listed live directory; Pages has no SSR fallback for missing exported pages.
