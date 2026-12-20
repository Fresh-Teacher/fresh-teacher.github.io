# Cloudflare migration workflows

These four workflows run manually in **Fresh-Teacher/remix-of-class-compass-library-69 → Actions**. They do not run on push, deploy the app, or delete objects. Uploads preserve existing objects unless you explicitly select **overwrite**.

## Required GitHub setup

The workflows default to the original Cloudflare bucket account. You no longer need to create `R2_ACCOUNT_ID` just to use those existing buckets. To override it, set `R2_ACCOUNT_ID` as a repository Actions secret or variable (a secret takes precedence).

In **Fresh-Teacher/remix-of-class-compass-library-69 → Settings → Secrets and variables → Actions**, add:

- `R2_SECRET_ACCESS_KEY`: the secret access key of the R2 token, as a **repository secret**. This is the only setting that must be added.
- `R2_ACCESS_KEY_ID` (optional): only when you use a token you created yourself. Without it, each workflow uses the access key ID of the original token, exactly as the source repository did.

The access key ID and the secret must belong to the same token. With the original secret, leave `R2_ACCESS_KEY_ID` unset; with a new token, add both values from that token. The original defaults differ per workflow: the documents workflow uses one token, the image, cover and song workflows another. Revoke any credentials shared in chat and use a fresh pair.

Use a matching key pair authorized for all three existing buckets: `fresh-documents`, `thumbnails`, and `fresh-music`. These are GitHub Actions settings, not Lovable app secrets. Personal account settings and environment secrets are not automatically available to these jobs; these workflows do not select an environment. Keep the existing bucket names and public addresses unless you also update the app's resolvers.

There is no separate check step: the upload script itself names any missing setting. A dry run needs no credentials and does not verify R2 access; an HTTP 403 during upload means the key ID and secret do not match or the token may not write to that bucket.

After this change syncs, start a **new workflow run** on the updated branch rather than re-running an older failed run, which may use the older workflow definition.

## Recommended run order

1. **Migrate Digital Library Documents to Cloudflare R2**: choose `exodus` for only the current Exodus catalog, or `documents` for the external library catalogs. `github-documents` retains the original GitHub document snapshot. Start with `documents=20`, `dry_run=true`. Then turn dry run off for a small upload test. Use the default 10 GB batch cap for larger runs.
2. **Generate PDF Document Covers**: after documents have uploaded, choose the relevant class or `all`, initially with `limit=20`. This reads PDFs from `fresh-documents`, renders page one, and saves WebP covers in `thumbnails`. Missing PDFs are listed in reports, not invented.
3. **Migrate All Images to Cloudflare R2**: select a specific list first, then `all` as needed. Lists include site assets, the pinned Fresh-Teacher Assets media snapshot, music artwork, TV/radio logos, cast photos and lesson thumbnails.
4. **Migrate Fresh Radio Songs to Cloudflare R2**: start with `songs=20`, then larger runs with a GB limit.

Document and cover lists refresh from this repository's current integrated catalogs before each run, including all Exodus entries. Repeating a run skips already stored objects. Wait for a batch to finish before starting the next one. Download the run's **Artifacts** reports to see uploaded, skipped and unavailable sources; a green workflow does not mean every upstream file was accessible.

## Coverage and app cutover

Importing these workflows does not itself upload files or make every image use Cloudflare. Image and song manifests retain their original source snapshots. They are not an exhaustive inventory of every current external poster or image. The `site` list copies actual image files in `public/site-assets`, not `.asset.json` pointers. The `media` list copies its pinned Assets revision; newer images need an updated revision or explicit manifest entry.

The app now checks public Exodus PDF copies first and silently retains the original source when unavailable. Other image categories still require their matching app-side Cloudflare selection after uploads are verified. Never assume an upload completed from the existence of a manifest alone.

## Local checks

From this folder: `bun install --frozen-lockfile`, `bun run test:pdf-thumbnails` (requires `pdftoppm` and `cwebp`), and `node --test migration-coverage.test.mjs`. Refresh manifests with `node build-current-manifests.mjs`. These checks do not upload anything.