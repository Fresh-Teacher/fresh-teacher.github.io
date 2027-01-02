# Catalog database migration

- [x] Create catalog tables, summaries and the import tracker in Lovable Cloud (locked to the server; no public access yet).
- [x] Resumable importer: `python3 scripts/db-import/import_catalogs.py` (`--verify` compares totals with the files).
- [x] Import finished; database totals match the files for all six sections (623 MB used).
- [ ] Build the paginated, cached reading layer per section (Jobs first), with the JSON files as automatic fallback, including the GitHub Pages site via freshteachers.tech.
- [ ] Switch sections over one at a time, then remove each JSON folder only after it is confirmed stable.
- [ ] Radio stations are not in the listed folders (they use bundled snapshot modules); decide separately whether to move them.

# Clickable Shop book animations

- [ ] Link animated textbook thumbnails to their matching catalog details, preserving hover names.
- [ ] Link horizontal Readers covers to individual details and show names on hover and keyboard focus.
- [ ] Verify desktop/phone navigation, hover titles and focused tests.

# Shop label and animated book

- [x] Rename only the bottom tab to Shop, retaining the shopping-bag icon and existing catalog.
- [x] Connect the animated book to the saved app-owned Winners Bookshop artwork.
- [x] Desktop and phone checks confirm Shop, preserved tab order, original atlas loading and the animated book; 11 cover/animation tests pass and build checks are clean.

# FreshFlix discovery and desktop playback

- [x] Add explicit shelf links, end cards and genre shortcuts; counts use available catalog totals.
- [x] Enable continuous explore scrolling without skipping the first catalog batch and fit desktop playback within the screen.
- [x] Desktop/phone catalog links, end cards, genre shortcuts, exploration beyond page three and player sizing pass browser checks; 80 focused tests pass. Live provider playback was not tested.

# Repository import (Fresh-Teacher/fresh-teacher.github.io)

# Independent Entertainment sections

- [x] Fix the Radio counter destination, export legacy Eddy Kenzo/Kadongo Kamu bookmarks and include Music information pages in the sitemap; 60 focused tests pass, four Music pages render, both old bookmarks return 301 redirects, and all 3,363 sitemap pages have export entries.
- [ ] Copy the protected publishing list to fresh-teacher.github.io and deploy (waits on production repository update).

- [x] Move Music, live TV and educational videos to independent addresses and preserve old links.
- [x] Give each section its own branding, menu, footer, scoped search and recent searches; keep background audio.
- [x] Update Entertainment destinations, themes, metadata, sitemap and GitHub Pages exports.
- [x] Verify redirects, catalog-only searches, navigation, phone appearance and persistent audio; full suite passes (1,109 tests, 4 skipped), and final sitemap/audio tests pass.
- [ ] Verify isolated GitHub Pages output and live broadcaster playback on real devices (production deployment and provider availability not checked in this turn).

# Entertainment navigation

- [x] Add catalog totals to all six Entertainment cards using a compact summary; all 15 focused tests pass and counts fit at 320px, 360px and 1280px in both themes. Regenerate with `bun scripts/build-entertainment-counts.ts` after catalog changes.
- [x] Redesign all six destinations as horizontal cards with coordinated icon badges, short descriptions and live labels; browser checks pass at 320px, 360px, 768px and 1280px in both themes, Radio navigation works, and all 51 publishing/theme tests pass.
- [x] Split Entertainment into six cards for FreshFlix, Fresh Radio, Fresh TV, FreshTube, Fresh Music and Fresh Games; all six destinations and returns pass browser checks, with cards above the bottom bar at 360×519, 390×844 and desktop sizes in both themes; all 33 focused tests pass.
- [x] Replace the four bottom links with Library and Entertainment; preserve existing section themes.
- [x] Add the three Entertainment cards and include the hub in GitHub Pages exports.
- [x] All 27 focused tests pass; browser checks cover all three cards, returns, highlighting and phone/desktop appearance in both themes.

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
- [x] Use https://freshteachers.technology for canonical links, structured data, the sitemap and robots.txt; GitHub Pages keeps its own origin.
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

# Entertainment performance

- [ ] Regenerate compact totals automatically during production builds.
- [ ] Skip unused icon downloads, speculative link loading and festive animation on the hub; defer its closed menu.
- [ ] Honour low-resource device and Save-Data signals for festive animation elsewhere.
- [ ] Verify focused tests, phone/desktop navigation, requests and build checks.

# Seasonal switch and narrow-phone title

- [x] Make the seasonal switch stop festive door audio and restore the creak; all 33 focused tests pass, with real playback, remembered choices and switching verified at 320px and desktop.
- [x] Add an app-wide snowflake switch in each top bar, retaining low-resource safeguards; 18 focused tests pass, including cancellation and saved preferences.
- [x] Fit the complete Library title on 320px phones; browser checks pass for all seven section switches, navigation and reload, and phone/desktop appearance.

# Entertainment presentation and information links

- [ ] Reorder the six cards, add a red video play icon, and pulse red LIVE indicators with reduced-motion support.
- [ ] Give all six sections their own Quick Links and Legal destinations and relevant text.
- [ ] Verify mobile/desktop appearance, footer navigation, publishing entries and build checks; save changes.

# Comprehensive information pages

- [x] Expand About Us, Disclaimer, Terms of Service and Privacy Policy across the Library and all six Entertainment sections with verified practices.
- [x] Check all 28 rendered pages and 320px privacy-page readability; section link/export/ad-exclusion tests pass and the build is clean.
- [ ] Owner review of legal wording before production deployment (requires the owner's review and applicable legal advice).

# Bookshop
- [x] Replace Bookshop class buttons with glass shelves, Library class covers, and the supplied doors and arrow; entry and class navigation verified on desktop and phone. Audible playback remains a real-device check.
- [x] Add Library-style glass shelves, category menus, book listings, details and bottom navigation from Nursery to Tertiary.
- [x] Fix duplicated Bookshop class prefixes; nine focused tests pass. Desktop and 360px phone checks pass for class/category/details navigation, refresh, list/search state, dark theme and Library return; all 17 class menus show five categories. Publishing addresses are included; a full production export was not run.
- [ ] Replace clearly labelled examples with real stock, covers and prices (waits on owner's catalog); sales remain unavailable.

# Bookshop-first catalog import
- [ ] Bake all 10 uploaded catalogs into small browse pages, seller search indexes and detail shards.
- [ ] Replace example cards/details with real catalog metadata, search, seller filtering and pagination.
- [ ] Make Bookshop the entry point while preserving the free Library and bounded publishing paths.
- [ ] Verify catalog integrity, search, navigation, phone/desktop appearance and build checks.

# Verified FreshFlix movie import

- [x] Added every remaining resolved Contabo and YouTube source without provider checks, preserving the earlier 1,344 imports; catalog now has 1,396 sources (1,269 Contabo, 127 YouTube) and 5,643 unique cards. Refreshed summaries and verified import, search/detail identity and playback-source tests.

- [x] Audited every supplied Contabo and YouTube source; imported 1,344 source versions (1,249 Contabo, 95 public YouTube), excluding six decoding failures and unavailable YouTube IDs; existing catalogs retained.
- [x] Integrated shared YouTube/file playback, preferred Contabo sources and correct-extension downloads; browser search/detail checks confirm MP4, MKV, M4V and WebM starts and YouTube provider/fallback links.
- [x] Regenerated summaries (5,603 movie cards); all 106 targeted catalog/player tests pass and latest build is OK.
- [x] Saved Contabo/YouTube-only import and durable verification summary; 110 of 117 non-MP4 files started in Chromium.
- [x] Full-suite completion: 1,192 tests pass and four are skipped; educational export coverage and retained archive fixtures pass. Embedded YouTube playback, physical-device codecs and production export remain unconfirmed as listed below.

# Temporary FreshFlix provider outage
- [x] Hide the older catalog across browsing, search, movie/series details and summaries without deleting it; show the imported Maasokulutimbe collection only, including saved-list filtering.
- [x] Verify visibility rules, imported movie navigation and catalog totals: 1,396 sources across 1,325 movie cards; desktop/phone browsing and archived bookmarks pass.

# FreshFlix validation
- [x] Investigate the 46 failures, retain archive tests and verify imported-only behavior across all catalog paths; archive fixtures run separately from active visibility tests.
- [x] Fix visibility and publishing regressions; full suite passes with 1,192 tests and four skipped. All 3,502 live sitemap paths have export entries.
- [x] Verify desktop/phone browsing and direct download/YouTube fallback controls; MP4, MKV, M4V, WebM and MOV samples start in Chromium, and MP4 continues on phone viewport.

- [ ] Confirm embedded YouTube playback and all movie codecs on physical devices (requires provider access and owner device checks); direct YouTube watch and download fallbacks are verified.
- [ ] Verify a complete isolated GitHub Pages export and production playback (requires production publishing; bounded path tests pass).

# Preview-first Library and Bookshop details
- [x] Move the file preview and book cover before titles, actions and item information; keep package pages without previews intact.
- [x] Verify phone (360×575) and desktop (1280×1800) first-screen placement; all 16 focused detail/navigation tests pass. Save without publishing. These checks cover placement, not remote PDF completion; the sampled Bookshop cover is the catalog's existing “Photo coming soon” image.

# Deliberate menu taps
- [x] Investigate Bookshop's tap: Sort by, Seller and Share all open on the next touch tap after a scroll at 360×643; no Bookshop fault reproduced once scrolling settles.
- [x] Verify Library document Sort by/Share and FreshFlix/Fresh TV navigation on a 360×643 touch screen; correct missing swipe-left close in the independent Fresh TV menu. Focused menu tests pass.
- [ ] Check the Library-wide share button in the running app (waits on owner's choice to restore an entry point: LibraryShare/InstallCard exist but are not mounted by the current shell). Its swipe-then-tap regression test passes.
- [x] Save the menu correction in project history without publishing.
- Separate existing publishing-list check: 16 failures in github-pages.test.ts on this remix, not just the previously reported lesson entry; no publishing/export files changed for the menu request.

# Bookshop detail cleanup
- [x] Use the existing official WhatsApp glyph for seller enquiries; show author and seller information once and keep one price-confirmation reminder.
- [ ] Verify desktop and phone details, contact options and focused tests; save without publishing.

# Bookshop SEO and advertising
- [x] Give all Bookshop content pages unique search/share metadata and structured information; keep catalog loading and sitemap boundaries.
- [x] Add shared page and eight-item catalog ad slots; exclude legal pages and preserve preview safeguards.
- [x] Verify focused tests (46 Bookshop tests and 13 ad tests), rendered desktop/phone pages and the latest build checks; metadata, inline/page placements and legal exclusions pass.
- [ ] Configure the final public address and verify live ads after production deployment (waits on the owner’s address and deployment).

# Selective ad timing and spacing
- [x] Request the document action ad immediately; keep lower and catalog ads scroll-triggered.
- [x] Use six-item catalog spacing and one trailing ad for lists of up to six items.
- [x] Mount the homepage ad on door opening; 70 focused tests and browser door/session checks pass, with a clean build.
- [ ] Measure live ad delivery and earnings after deployment (requires production traffic and AdSense reporting).

# Class resource category navigation
- [x] Group Examinations and Holiday Packages with the other class resource categories and order the jump buttons in a grid.
- [x] Verify all class destinations and category order across 17 class catalogs (19 tests); every jump scrolls correctly on Nursery, Primary, and Secondary pages at desktop and 360px phone sizes. Build checks pass.

# Portable Bookshop textbook covers
- [x] Save 42 unique Winners Bookshop homepage thumbnails and the 40-cover atlas as project-owned assets; use the atlas for the animated scroll book only.
- [x] Change the animated cover to Fresh Textbooks; desktop and 360px phone checks pass, all 44 row thumbnails load, 13 focused tests pass and build is OK. A full production export was not run.
- [x] Restore the original Readers horizontal carousel; desktop and 360px phone checks confirm all 50 Readers thumbnails load and the separate animation activates with the saved textbook atlas. Seven focused cover tests pass and build is OK.

# Bookshop class-first homepage

- [x] Remove the old welcome area, put classes first and retain the standalone Fresh Textbooks animation.
- [x] Check desktop and phone class visibility, scrolling animation and original Readers carousel.

# Bookshop entrance refinement

- [x] Remove the red shelf background and move the heading below the shelves; doors fill the first screen edge to edge below the top bar. Desktop and 360×575 phone entry, all 17 classes, class navigation and preserved Readers carousel pass; 12 focused tests and build checks pass.

# Bookshop shelf handoff
- [x] Match the Library instruction font, remove the heading below the shelves, and update the animation subtext.
- [x] Verify desktop and 360px phone appearance, fallback and active animation captions; 12 focused tests pass and build is OK.
- [ ] Fit the opened fallback book title, price and button (waiting for a screenshot identifying the book; current animation fallback has no button).

# FreshFlix catalog restoration
- [x] Restore archived Mobifliks movies and Luganda series alongside the imported collection.
- [x] Rebuild FreshFlix catalog summaries, visible IDs and Entertainment totals: 5,643 movie cards and 990 series.
- [x] Verify restored search, details, series, saved items, desktop/phone browsing and focused tests; 328 relevant tests pass. The separate existing educational static-export failure remains listed under FreshFlix validation.

# Bookshop Library asset replica
- [x] Reuse the Library entrance, shelf assets, styles and touch interactions in Bookshop; retain its catalog and seller actions.
- [x] Verify entrance assets, glass shelves, class navigation, search and remembered opening at 1280px, 390px and 360px; recovered textbook animation activates and 49 focused tests pass.

# Reelplexi in FreshFlix
- [ ] Add paginated Reelplexi shelves, movie search and detail pages alongside existing catalogs.
- [ ] Request short-lived playback grants on demand without exposing the main key; support static Pages through the published app.
- [ ] Verify provider mapping, failure handling, browser navigation and build checks.
- [ ] Verify live provider playback after Reelplexi removes its Cloudflare browser-signature block (current live test returned error 1010).

# Reelplexi movies in FreshFlix

- [x] Signed live connection, movie shelf, search, detail pages, in-page player with recovery, downloads and VJ versions; 15 tests pass, and the video file answers for freshteachers.technology.
- [x] Second key for the preview address and fresh-teacher.github.io, chosen by the visitor's website address; a real browser played the video as the GitHub site, the preview address and freshteachers.technology.
- [ ] Publish, so freshteachers.technology serves the GitHub site's requests with the second key; then watch a movie on fresh-teacher.github.io once its own copy includes the Reelplexi pages.
- [ ] Reelplexi's hosted backup player returns a server error from their side (POST /v1/embed/token → 500); report to their support.
- [ ] Series, and saving the catalog in Lovable Cloud to spare the monthly request quota (not started).
- [ ] FreshFlix search page tests fail on a missing useHydrated mock from the earlier merge.
- [ ] Preview, GitHub site and freshteachers.tech share the key saved as REELPLEXI_PREVIEW_API_KEY (the earlier second key was overwritten and lost). Waiting on the owner: that key's Serverless Crypto Public Key must be this site's public key or empty, and its Allowed Domains need fresh-teacher.github.io, freshteachers.tech and the id-preview address; then re-test playback.

# Making this repository the live GitHub site

- [x] Publishing workflows (deploy to GitHub Pages, Studio updater, sync) and their scripts copied from fresh-teacher.github.io; the full Pages build passes here (5,924 pages, sitemap and media checks OK).
- [ ] Owner, on GitHub: rename the old repository, rename this one to fresh-teacher.github.io, set Pages source to GitHub Actions, then run "Deploy standalone library to GitHub Pages".
- [ ] Owner: copy the fresh-tv-studio branch into this repository and repoint Cloudflare if the Studio website should keep updating.
- [ ] Movie information (TMDB) for the Pages site still comes from garden-paths-movie-atlas.lovable.app; this project has no movie data key of its own.

# Entertainment banner parity
- [x] Copy the live repository’s FreshFlix logo and featured banners for FreshFlix, Fresh TV, Fresh Radio, FreshTube and Fresh Music; retain Reelplexi and existing catalogs.
- [x] Verify all five banners at desktop and phone sizes, logo loading, previous/next controls, reduced-motion behavior and layout; nine carousel tests pass and build checks are clean.

# Jobs repository import
- [x] Import original pages, scoped design and static archive; add Jobs to the bottom navigation.
- [x] Verify archive search, detail/company/alert navigation, desktop/phone appearance and build checks; 33 focused tests and browser checks pass. The original alert form remains an explicitly labelled preview without email delivery.

# Shared Jobs and Bookshop experience
- [x] Reorder bottom navigation and give Jobs the wooden header with job-only search and shared footer.
- [x] Restore shared chat, scroll-to-top, install shortcut, section theme controls and consistent door/decorations.
- [x] Verify desktop/phone interactions, focused tests and build checks; save changes.
