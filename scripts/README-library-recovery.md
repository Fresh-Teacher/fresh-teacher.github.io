# Library search recovery

## What is included

- A checked-in selection of 12,000 canonical document pages from the pinned public catalog (76,150 eligible documents in the current snapshot).
- Real HTML at `/doc/<existing-slug>/index.html`, rather than relying on GitHub Pages' HTTP-404 application shell.
- A recovery sitemap listing exactly those selected document pages plus the existing public hubs.
- Exact `/Pdflip/<registered-page>.html` aliases, with immediate HTML redirects and canonical links. On the dynamic app these use HTTP 301. Unknown URLs remain missing rather than being redirected to the homepage.
- Search results declare `noindex, follow`. Crawling remains allowed so Google can read that directive; blocking search in robots.txt would prevent that.

## Manual production deployment

In the `Fresh-Teacher/fresh-teacher.github.io` repository, set **Settings → Pages → Source → GitHub Actions**. After copying and reviewing this workflow, open **Actions → Deploy GitHub Pages → Run workflow**, choose **recovery**, and run it on the reviewed branch. The workflow builds and validates the export before uploading only `dist/client`; a failed build cannot proceed to deployment. Choose **standard** only when you intentionally do not want the extra document pages. No push or sync triggers a deployment automatically.

For a command-line deployment, use **`bun run build:pages:recovery`** instead of `bun run build:pages`, then upload `dist/client`. The existing publishing scripts and commands are unchanged; sync preserves the target repository's existing workflows byte-for-byte. Consequently, if the target already has a deployment workflow, these workflow updates must be reviewed and copied there explicitly once rather than relying on app sync to overwrite it.

### Configure app sync

- Enter the current remix's **owner/repository** in the sync workflow's **source_repository** field, or save it as the target repository's **LOVABLE_SOURCE_REPOSITORY** Actions variable. There is no hardcoded parent-project fallback. Missing or same-repository values stop sync before any app files are copied.
- For a private source repository, add **LOVABLE_SOURCE_TOKEN** as a GitHub Actions secret with read-only contents access to that source repository. The target's normal GitHub token cannot generally read another private repository. Do not put this token in source code.
- Run sync in **dry_run** mode first; then run normally to prepare a review pull request. Merge after review and deploy separately.

### Static hosting and optional movie service

The Library reader, its 20-second timeout, failure notice, and navigation cleanup run in the browser and need no server on GitHub Pages. Local FreshFlix catalogs also work without a server. GitHub Pages does not run the app's server functions or use Lovable secrets: remote TMDB discovery/trailers require an independently deployed movie-data service. If one is already available, set the GitHub Actions variable **VITE_MOVIE_DATA_ORIGIN** to its public HTTPS origin; the server retains the TMDB secret. Otherwise leave it empty and remote shelves remain empty. Never add the TMDB key to a `VITE_*` variable or the static site.

All current media pointers use the external Assets repository. If future pointers use Lovable-hosted media, set **STANDALONE_ASSET_ORIGIN** to the current reachable app origin before exporting; stale preview defaults are not a replacement for that setting.

The recovery command stages outside the source tree, resolves media pointers, builds with two prerender workers, runs the existing output/sitemap checks, then verifies every selected document file and adds legacy aliases. It refuses missing destinations and caps the total export at 30,000 files. A complete production recovery export has not been run in the editor; its output checks must pass before deployment.

To refresh the selection after updating the pinned catalog, run `bun run catalog:seo` and review the changed inventory. Selection is deterministic and prioritizes resource catalog entries, not measured traffic; use the Search Console URL export to prioritize actual landing pages in a future pass. The long tail retains its existing reader URLs, but is not claimed as HTTP-200 static content on GitHub Pages.

## Limitations and follow-up

### AdSense rollout for fresh-teacher.github.io

1. Sync this remix into the production repository and review/merge its pull request. The live site still serves the older document-only ad filter until that deployment happens.
2. Review and copy `.github/workflows/deploy-pages.yml` into the production repository explicitly: its current workflow only runs `build:pages`, and app sync deliberately preserves existing workflows. Select the **recovery** export to publish the 12,000 selected document pages; the other document URLs are not claimed as recovered.
3. Before uploading, run the ad regression tests (`bunx vitest run src/test/adsense.test.ts src/test/manual-ads.test.ts src/test/freshflix/seo-adsense.test.ts --maxWorkers=2`) alongside the export safeguards. Ads default on only for approved production hosts, with `VITE_ENABLE_ADSENSE=false` as an explicit disable switch. Preview hosts never request ads.
4. After deployment, confirm `/ads.txt` returns HTTP 200 and the exact `google.com, pub-8782637659456848, DIRECT, f08c47fec0942fa0` line. Confirm sampled recovery document URLs return HTTP 200, their canonical tags point at the same document, and the sitemap lists emitted pages. Submit that sitemap and inspect representative URLs in Search Console.
5. In AdSense, inspect **Sites** and **Policy center** for this specific domain, including ad-serving limits and crawler issues. Review traffic, page RPM, impression RPM, coverage and Active View for this site separately. Compare equivalent date ranges and devices before attributing the earnings decline to one cause.
6. Review Auto ads in the publisher dashboard, including mobile anchors and vignette frequency, using an experiment rather than forcing more ads. These account settings cannot be changed by this source update. Do not click your own ads or drive incentivized clicks. FreshFlix content must have the necessary rights and meet Google Publisher Policies; this update does not establish eligibility.

The homepage now places one manual catalog unit after the shelves, only after the door opens. Catalogs keep their existing one-per-eight-document spacing; document pages retain separated top/bottom units. Both experiences reuse one publisher script on client navigation, skip hidden/zero-width units, and avoid duplicate requests. A script or rejected queue can retry on a subsequent navigation/visibility event without refreshing successful ads.

A missing ads.txt file on another domain does **not** establish a penalty across all sites in the account. The valid fresh-teacher.github.io seller record is unchanged. Earnings and search recovery are not guaranteed, and no live ad impressions were generated during verification.

- Existing PDF files cannot be redirected by application routing on GitHub Pages. They still open/download normally. No HTML is written with a `.pdf` extension and no blanket PDF crawler block is added. Moving PDFs to a host supporting HTTP redirects or `Link: rel=canonical` headers is a separate hosting decision.
- The exact 142 reported 404 URLs still need the Search Console CSV export; screenshots are not a complete URL inventory.
- `ictteachersug.net/ads.txt` is on a different site and is not changed by this deployment.
- Search Console clicks and AdSense page views remain different measurements. These changes do not guarantee matching numbers, rankings, or revenue; measure after deployment and recrawling.