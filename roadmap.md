# Repository import (Fresh-Teacher/fresh-teacher.github.io)

# Document viewer loading

- [ ] Keep one loading indicator and cancel pending pop-up startup on Back or Close.
- [ ] Show slow-file options after 20 seconds without declaring a large PDF missing; handle actual errors.
- [ ] Verify pop-up and embedded reader loading, cancellation, and failure tests and browser checks.

# Official MacVG game covers

- [x] Verify all 450 official cover URLs return real images.
- [x] Replace catalog, search, game details and featured shelf cover URLs; archive foreign pointers outside publishing.
- [x] All 40 game/media tests and 11 Pages checks pass; desktop/phone covers load and the isolated media export completes.

# Search shortcut consistency

- [ ] Make the keyboard hint readable in both themes across all four wooden top bars.
- [ ] Verify section-specific keyboard search, typing safeguards and desktop/phone appearance.

# Fresh Games Cloudflare covers

- [x] Resolve GameMonetize covers to uploaded Cloudflare WebP images first across cards, history, recommendations and player posters; retain MacVG assets and provider fallback.
- [x] All 33 Fresh Games tests pass, including missing-image fallback; desktop and phone load real Cloudflare covers on the homepage and player without provider-cover requests.

- [x] Copy the app's pages, styles, bundled catalogs, tests and scripts; keep this project's platform files.
- [x] Build OK; library, Radio, Fresh TV and About open on desktop and phone.
- [ ] Add the TMDB key so Fresh TV movie details load live (waits on the owner's key).
- [ ] Check audio/video playback and document downloads.
- [x] Export existing Fresh TV education collections and lessons; the education export test now passes.
- [ ] Update the canonical address (still https://fresh-teacher.github.io) once the final address is chosen.
- The repository's .github workflows and its roadmap were left in the source repository.

# Fresh Games speed-up (low-data visitors)

- [x] All 450 MacVG covers use verified official public originals; inaccessible compressed copies were removed from publishing.
- [x] Cards: no blurred second picture when the cover already fills the card; later pictures load only near the screen.
- [x] Smaller search list (about 1.35 MB compressed, only on search) and game detail files under 39 KB; browser lists read as static files. Persistent cache reuse depends on hosting headers and is not guaranteed.
- [x] Game page shows the cover with a Play button; no provider request or iframe before the tap. Verified on desktop and phone, including throttled phone search.
- [ ] End-to-end third-party gameplay remains unverified: Tetris provider responds successfully, but the initial frame was blank in the check. Other providers and devices require real gameplay checks.

# Fresh Games shared navigation and footer

- [x] Match the wooden top bar and menu/search/theme icons, keeping actions specific to Fresh Games.
- [x] Use the shared footer with working existing page links and light/dark colors.
- [x] Verify desktop and phone navigation, game search, theme and the tap-to-play screen.

# Christmas decoration

- [x] Match Munowatch's hanging string, glowing lights and snowflakes without star, gift or tree icons.
- [x] Check desktop and phone appearance and reduced-motion behavior.

# Festive library sound

- [x] Play the uploaded Christmas song instead of the door creak from December 18 through January 5; retain the creak outside the season.
- [x] Keep the song as a project-local asset, not in Lovable Cloud or hosted asset storage, and recheck playback.
- [ ] Keep door audio mounted across page changes and use non-preloaded in-app bookcase links; verify desktop and throttled phone navigation.

# Ugandan radio catalog expansion

- [x] Audit all 319 Radio-Uganda directory listings and compare them with existing Uganda presets and international stations.
- [x] Test every new HTTPS stream for a real audio response; exclude HTTP-only, duplicate and unavailable listings.
- [x] Add 204 verified stations, including CBS Emmanduso and CBS Ey'Obujjajja, with their listed locations, frequencies and artwork.
- [x] Update catalog tests and verify Uganda filtering, station search, details and CBS playback on desktop and phone.

# Radio homepage update

- [x] Put CBS Emmanduso first and Galaxy second in the carousel, removing Radio Pacis.
- [x] Add Local radios before Live radios, with Ugandan stations and a link to the full local directory.
- [x] Verify desktop, phone and current preview size, including real CBS carousel playback; all 40 focused tests pass.
- [x] Run the full suite: 920 pass, 4 skipped; only the already-listed Fresh TV static education export test fails.

# Radio directory browsing

- [x] Automatically append station batches while scrolling instead of requiring Show more stations.
- [x] Make station thumbnails open their dedicated pages while preserving the separate play button.
- [x] Verify scrolling, filters and station navigation at 1280px, 390px and 889px; all 28 focused tests pass.

# Universal direct downloads

- [x] Replace Library document, embedded-viewer, flipbook and song blob/iframe downloads with direct web links in browsers and Android WebView.
- [x] Send Content-Disposition attachment from every named document download address while keeping plain preview addresses inline.
- [x] All 95 focused download tests pass; real PDF and MP3 downloads save successfully in desktop and Android-WebView-like Chromium, with valid contents and filenames.
- [x] Run the full suite: 916 pass, 4 skipped; only the already-listed Fresh TV static education export test fails. Subsequent song attachment change passes its focused tests.
- [ ] Confirm the native Android wrapper on a physical phone (waits on the owner's installed Android app); browser emulation cannot test its native DownloadManager.

# Native document printing

- [x] Replace canvas-page preparation and blank popups with native PDF printing and a direct PDF-viewer fallback.
- [x] Remove flipbook print page-selection menus and use the same PDF print flow.
- [x] All 10 focused tests pass; desktop document and popup-flipbook buttons request native PDF printing without a submenu. Android-like Chromium exposes the PDF-viewer fallback; no canvas pages or blank popups.
- [ ] Verify Android system printing and downloads on a physical phone (waits on the owner's installed app).


# AdSense coverage and navigation

- [x] Emit the exact AdSense script in GitHub Pages HTML, preserving preview and legal-page safeguards; 63 focused tests and homepage/class/Radio preview checks pass, build OK.
- [ ] Deploy the updated export to fresh-teacher.github.io and request AdSense verification (waits on the owner's GitHub Pages deployment and AdSense account).

- [x] Remove document-only ad eligibility; production defaults on without relying on an unset build flag, preserving preview and legal-page safeguards.
- [x] Use one shared script and visible-slot request flow across all four sections; navigation gets fresh elements, without timed refreshes.
- [x] Add Radio, TV, Games and Library homepage placements outside players and controls; remove fixed-height creative clipping.
- [ ] Verify focused ad tests and desktop/phone placements and navigation.
- [ ] Verify live ad serving and earnings after the owner syncs and manually deploys to GitHub Pages; preview cannot generate real ad impressions.

# Class resource card labels and counts

- [x] Show full category-specific names on all class cards.
- [x] Calculate totals from visible catalog documents, including merged additions and mixed collections.
- [x] Verify focused tests and desktop/phone class browsing: 55 tests pass (one existing skipped); all 17 class addresses show full names and totals; current-size, phone, dark theme and document navigation checks pass.

# Fresh Games search visibility

- [ ] Add canonical links, matching search/share tags and structured information to games pages; exclude personal history from search.
- [ ] Include the games homepage, all category hubs and seasonal pages in the sitemap and bounded GitHub Pages export.
- [ ] Verify metadata, sitemap, focused tests and desktop/phone browsing.
- [ ] Deploy to fresh-teacher.github.io and submit the sitemap to search engines (waits on the owner’s deployment and webmaster accounts).

# SEO discovery improvements

- [x] Add real page-cover share tags and exclude Library/Radio search results from indexing; browser checks pass.
- [x] Add a visible homepage introduction and section links without changing the door interaction; desktop/phone and dark-theme checks pass.
- [x] Align sitemap, canonical URLs and bounded Pages exports, including 48 representative document pages and existing lesson routes; focused discovery tests pass and preview sitemap lists all 48 documents and 2,444 lessons.
- [ ] Verify focused tests, rendered pages, static export and build checks.
- [ ] Deploy to fresh-teacher.github.io and check indexing in Search Console (waits on the owner's deployment and account).

# Cross-section search improvements
- [x] Fix Radio short-word, artist/title, reordered and misspelled song queries with ranked results; regenerate the complete 102,278-song index.
- [x] Fix TV search focus, local search history and original-language fuzzy ranking.
- [x] Improve Games punctuation/typo matching, category context, total counts and more results; keep open search clear of headings and remove duplicate clearing controls.
- [x] Verify focused tests, desktop/phone browser search flows, pagination, refresh and latest build checks; full suite passes with 1,081 tests and 4 skipped.

# Library-style Radio and Games search
- [ ] Share the Library quick-search popup and preserve its document navigation.
- [ ] Connect Radio song, artist and station previews with separate recent searches.
- [ ] Connect Games previews and counts while preserving category context and worker search.
- [ ] Verify keyboard, recent searches, full-results navigation, phone sizing and both themes; run tests and commit.
