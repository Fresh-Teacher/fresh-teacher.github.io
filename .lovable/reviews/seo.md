# SEO review

2 findings are failing.

| Finding | Level | State |
| --- | --- | --- |
| Crawler rules need attention | mid | failing |
| Sitemap needs attention | mid | failing |
| Home page is reachable | low | passing |
| AI assistants can see your site as markdown | low | passing |
| Search engines see your fully-rendered pages | low | passing |
| Page basics are set | low | passing |

## What to improve first

Both failures concern the address given to search engines. Your crawler instructions point to a sitemap on `fresh-teacher.github.io`, and the sitemap lists pages on that address instead of `freshteachers.technology`.

The recommended corrections are to point the crawler instructions to `https://freshteachers.technology/sitemap.xml` and use `https://freshteachers.technology` for the sitemap's page addresses. These corrections do not require changing your site's appearance or visitor features.

## Review limits

The page-basics and website-access checks are current. The metadata check has an unknown status, so page titles, descriptions and sharing information are not confirmed by this review.

Google Search Console is not connected here. Whether Google has crawled or indexed your pages, their rankings and their search traffic remain unknown. Connecting Google Search Console would let you measure those results; these website checks alone cannot establish them.

No website changes have been made.