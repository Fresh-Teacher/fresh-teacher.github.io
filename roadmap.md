# Restore repository app

## Production AdSense coverage
- [ ] Restore production ad loading by default, including in-app navigation and shared-script reuse
- [ ] Add a homepage placement after the class shelves, hidden until the door opens
- [ ] Verify ad authorization, placement safety, metadata, and static recovery safeguards
- [ ] Publish reviewed recovery export to fresh-teacher.github.io (requires GitHub Actions access)
- [ ] Review AdSense serving restrictions and Auto ads settings (requires publisher dashboard access)

## FreshFlix scroll loading feedback
- [x] Use the animated FreshFlix logo while homepage shelves and category grids load
- [x] Verify slow-loading feedback on phone and desktop and run focused regressions (20 tests passed; logo renders, ring rotates, and indicator clears after delayed requests; no browser errors)

## GitHub Pages readiness
- [ ] Add a manual Pages deployment with standard/recovery export selection and output validation
- [ ] Replace the outdated sync source with an explicit repository setting
- [ ] Test static hosting safeguards and document failure/navigation recovery
- [ ] Run the production deployment (waiting for GitHub Actions access)

## Library search and AdSense recovery
- [ ] Generate bounded static document pages and include them in the recovery sitemap
- [ ] Recover known legacy flipbook links without redirecting unrelated URLs
- [ ] Keep search results out of the index without blocking Google's access to noindex
- [ ] Verify document reading, canonical links, and recovery-export safeguards
- [ ] Map the remaining reported 404s (waiting for the Search Console URL export)
- [ ] Deploy recovery export to GitHub Pages (manual production deployment)


## Static migration and installation follow-up
- [x] Keep install reminders above bottom navigation and move Library installation above WhatsApp (banner covered the WhatsApp button on phones; it now lifts above both floating actions)
- [x] Verify installed-state hiding and phone/desktop placement (both reminders hidden once installed, on phone and desktop)
- [x] Check missing FreshFlix static entry pages and empty series-stream behavior (all 802 prerendered paths cover every indexable FreshFlix page; the watchlist stays out on purpose as it is noindex; episodes with no video show the in-frame notice with Watch disabled, and no catalog row currently hits that case)

## External media cleanup
- [x] Verify all local media exists in the external Assets repository
- [x] Redirect all app media references while preserving bundled movie and series JSON (all six catalog hashes unchanged)
- [x] Verify actual remote logos, thumbnails, library images, fonts and the curious-cat GIF (phone/desktop; no local-media requests after deletion)
- [x] Remove verified local media and offline scraping caches, run regression tests and commit (12,242 identical remote files; 460 tests passed, 4 skipped; 13 export tests passed)

## FreshFlix remaining performance fixes
- [x] Bound the series grid to 30 cards per page and keep full-catalog filtering usable
- [x] Stop cold movie and TV visits fetching homepage shelves; reuse cached recommendations only
- [x] Synchronize generated category paths and verify real local-detail thumbnail fallbacks
- [x] Run regression tests and verify real browsing on phone and desktop (455 passed, 4 skipped; no browser errors; real network savings and full stream playback remain unmeasured)

## FreshFlix mobile data savings
- [x] Defer extra homepage fetching and progressively mount shelves
- [x] Cap TMDB card artwork at w185/w342
- [x] Load playback library on watch intent only
- [x] Disable route prefetching, including series/shelf links
- [x] Make FreshFlix web fonts nonblocking with system fallbacks
- [x] Keep local search immediate; debounce remote search 400ms with a two-character minimum
- [x] Replace movie/series backdrop blur with overlays
- [x] Run regression tests and verify browsing, search and playback intent on phone and desktop (no published visitor vitals available; real movie player downloads only after Play)

## Local movie artwork
- [x] Create and test resumable WebP baking for both movie catalogs
- [x] Download all available posters, horizontal backdrops and thumbnails; report failures (10,632 saved, 10 unavailable sources retain existing links)
- [x] Prefer baked images on cards, jumbotrons and player covers; preserve fallback behavior
- [x] Verify local-image rendering on desktop and phone and commit the work (60 frontend tests and 5 baker tests passed; external image servers blocked during cover verification)

## Local movie metadata enrichment
- [x] Refresh incomplete public-source details while preserving existing metadata (public pass found no new fields; TMDB gap pass added details to Lifeline and a backdrop to Big Octopus)
- [x] Add resumable Mobifliks baseline scraping and conservative TMDB matching (gap-only preservation, exact VJ source matching, conflicting-ID rejection tested)
- [x] Check both bundled catalogs and report source gaps honestly (330 successful TMDB lookups, only two changed releases; 822 unmatched film identities retained unchanged; coverage in scripts/metadata-enrichment-report.json)
- [x] Load catalog cards/details locally without runtime metadata lookups (existing local-only path verified)
- [x] Test fallback, matching, identity preservation, and verify a real movie page (13 Python and 39 frontend tests passed; Lifeline details and cast verified on phone/desktop; all 4,698 release identities and streams unchanged)

- [x] Inspect source routes, assets, services, and data
- [x] Restore application source and bundled media without repository metadata
- [x] Preserve target platform configuration and required dependencies
- [x] Restore and verify the public TMDB movie-data endpoint
- [x] Run focused tests and inspect the restored app on desktop and phone
- [x] Request the existing TMDB API key securely for live-provider verification

## Mobifliks recovery (Dec 2026)
- [x] Series: 917 of 1,041 series refreshed, 1,106 seasons verified (155 seasons still unverified)
- [x] Luganda movies + cartoons: added 92 releases via verified file-name matching
- [ ] Remaining Luganda/cartoon recovery: previous member scan cancelled; unresolved rows need further source checks
- [x] English recovery: imported 95 unique titles from 99 verified cached rows; unchecked/problematic titles excluded

## Catalog visibility and search separation
- [x] Publish verified English cache entries into the bundled catalog
- [x] Add non-translated movies to category navigation
- [x] Separate local series and TMDB trailers in search filters and groups
- [x] Verify catalog, category browsing, search and correct English playback selection (live source timed out; actual playback not confirmed)

## Player notices
- [x] Delay slow-connection recovery to 20 seconds without stopping playback
- [x] Place slow-connection, unavailable and playback-error notices inside the video frame
- [x] Verify retry, cancel and request actions on desktop and phone (44 tests passed; stalled and unavailable movie flows verified in the browser)
