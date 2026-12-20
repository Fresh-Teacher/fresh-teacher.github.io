# Eid celebration
- [x] Add matching lanterns, crescents and golden sparkles for both Eid holidays.
- [x] Verify lunar scheduling, reduced motion and phone/desktop placement across all sections (12 focused tests and browser checks).
- Calendar dates use Umm al-Qura estimates; Uganda's local moon-sighting announcements may differ.

# Christmas celebration
- [x] Raise lights beneath the slogan on the plank; verified Library, Radio and Fresh TV at 360px and 1280px, six focused tests and build checks.
- [x] Add site-wide string lights and gentle snowfall without remote media or scripts.
- [x] Keep reduced-motion support and stop rendering in background tabs, without a snow button.
- [x] Verify dates, phone/desktop navigation and build checks.
- [x] Verify bottom-rim lights and uninterrupted snowfall on phone and desktop (four focused tests and browser navigation checks).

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

# Native documents and PDF covers
- [x] Load Cloudflare prebaked covers first; generate missing accessible PDF covers lazily.
- [x] Use verified Google-file formats in native reading and named downloads; keep source backup.
- [x] Verify focused and full tests, running document cards, reader, and download paths.

# Offline library document audit
- [x] Add read-only resumable Cloudflare/upstream scan and CSV/JSON classifications.
- [ ] Verify inventory coverage, retry safety, report generation and a small live scan.

# Exodus library integration
- [ ] Add the 329 verified public PDFs to existing class and subject shelves without replacing catalogs.
- [ ] Support native PDF covers, reading and named downloads with a narrowly allowed public endpoint.
- [ ] Verify catalog placement, search, reader, downloads and build checks.

# Document printing
- [x] Replace the document detail Open original action with Print, preserving Download and Share.
- [x] Prepare every PDF page in a document-only print preview; explain unsupported formats and honour PDF printing restrictions.
- [x] Verify focused tests and a real four-page Exodus PDF on desktop, plus the phone action layout.
- [x] Confirm full regression tests (866 passed, 4 skipped), six focused printing checks, final build checks and four-page printed output.

# Cloudflare migration workflows
- [x] Import and adapt the four manual workflows with repository-only secrets.
- [x] Refresh document and PDF cover lists from current catalogs, including all 329 Exodus documents.
- [x] Check workflow syntax with actionlint, migration coverage, real PDF rendering and app resolver tests.
- [x] Restore the original account default, support repository ID variables, and report individual missing R2 credentials safely.
- [ ] Owner: save a fresh matching R2 key pair in repository Actions settings and start a new migration run after sync; no uploads triggered here.

# Confirmed Cloudflare media links
- [x] Check existing non-movie GitHub assets against their public R2 keys.
- [x] Point confirmed media copies and imported artwork consumers at R2 without changing catalog source hashes or movie providers.
- [x] Verify focused tests and library entrance in the running app (99 passed, phone and desktop, all 17 covers).
- [x] Resolve Tertiary and Google Drive graphics to their verified alternate R2 filenames.
- [ ] Upload missing door/page-turn audio and fonts (awaits owner migration credentials/workflow).
