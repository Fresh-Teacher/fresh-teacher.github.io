# Cloudflare file migration

- [ ] Independently verify complete storage inventory; owner-reported provider completion is not a full inventory audit.
- [x] Use Cloudflare-only delivery for owner-approved complete document providers and Howwe; retain incomplete-batch fallbacks and individual verification for images.
- [x] Route song downloads and Android document downloads to the selected stored copy.
- [x] Verify direct-provider rules, incomplete-batch fallbacks and Android addresses in focused tests; real Cloudflare PDF/MP3 downloads, song playback and desktop/phone document rendering passed.
- [ ] Finish inventory and upload missing files (awaits complete storage inventory and remaining uploads).

# Homepage counters

- [x] Add reference-inspired counter cards below Radio and Fresh TV heroes.
- [x] Verify animated totals, reduced motion, phone layout, and the full test suite (584 passed, 4 skipped).
- [x] Confirm Fresh TV totals: owner chose actual catalog counts.
- [x] Replace Radio totals with catalog totals in Radio Stations, Songs, Musicians order.
- [x] Make every Radio and Fresh TV counter card open its matching collection.
- [x] Verify counter values, navigation links, desktop/phone layout (320px and 360px), and the full test suite (590 passed, 4 skipped).
- [x] Archive eight invalid imported asset pointers; verify all 620 deployable media pointers without local downloads.
- [x] Preserve external station artwork in both publishing checks and update the protected GitHub files.
- [ ] Verify the complete Pages export under GitHub-style settings; Lovable preview-only prerender settings disable redirects.

# Repository import

- [x] Import all repository routes, styles, bundled content, and existing external sources.
- [x] Transfer all eight project-specific asset pointers and verify their bytes.
- [x] Resolve preview catalog compatibility and confirm build OK.
- [x] Run existing tests: 93 files passed, 549 tests passed, 4 skipped.
- [x] Exercise desktop and phone entrance, class navigation, search, radio, TV guide, sitemap, and transferred images.
- [x] Verify TMDB metadata: live movie data returns results with the saved key.
- [x] Confirm third-party audio/video playback: a movie played end to end (58 min), live TV "Watch live" started a stream, live stations now play, and song pages load.
- [ ] Update canonical address and external callers (awaits publishing and the chosen final address).

# Browsing experience

- [x] Show loading feedback during infinite scrolling.
- [x] Put Ugandan TV stations first, with translated movies below.
- [x] Stabilize section themes and honour explicit toggles.
- [x] Add a distinct movie download control for the selected release.
- [x] Check desktop and phone browsing and focused tests.

# Live radio stations (found while verifying playback)

- [x] Tapping a live station (Galaxy FM, Baba FM, Radio Pacis, Crooze FM) opens "Music couldn't be loaded" instead of the station. All 236 station links on the radio home are affected.
- [x] A missing catalog file must show the clean "Not in the collection" page, not a server error: the preview answers `accept: application/json` requests for absent files with 406, which `readCatalog` treats as a generic failure.
- [x] Movies play end to end; live TV "Watch live" starts a stream; ordinary song pages return 200.

# Low-data performance

- [ ] Keep full international catalogs out of startup; retain directories, search and station links.
- [ ] Defer Radio's lower shelves and artwork until needed.
- [ ] Default live TV to low-data quality and smaller buffers; offer a quality choice.
- [ ] Remove Radio's unnecessary icon-font requests while preserving Library icons.
- [ ] Verify focused tests, phone browsing and playback.

# Updated library merge (from remix-of-remix-of-class-compass-library)

- [x] Bring in updated pages, documents, lessons, wooden top bar, document sorting and tests; keep Pages publishing files, dependencies and local site assets.
- [x] Leave out the other project's unused backend files and private settings file.
- [x] Replace stand-in Tertiary cover and Google Drive thumbnail with the owner's own images.
- [x] Verify build, full test suite and key pages on desktop and phone.
- [ ] Shared wooden navigation (carried over as open from the other project): library menu closed on arrival; section searches and themes unaffected.
- [ ] Document previews for the new libraries use a same-site helper address that does not exist on GitHub Pages; decide how the live site should open them.

# Follow-up merge (from the corrected repository, remix-of-remix-of-remix-of-remix-of-class-compass-library)

- [x] Bring in movie autoplay with muted fallback, speed and quality menus, scrolling card-row arrows and widescreen lesson thumbnails.
- [x] Point the sync workflow at Fresh-Teacher/garden-paths-atlas.
