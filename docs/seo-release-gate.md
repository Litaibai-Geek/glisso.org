# T04: SEO / content quality release gate (no CI, no deployment)

Every game site is built **locally** and manually deployed to Cloudflare.
Run `npm run check:site`, `npm run check:content`, `npm run check:seo`
before building. The static build also runs `check:seo` automatically.
After building, run `npm run verify:cloudflare-static` to check exported files.

## What T04 validates

- Every published article's Markdown inline/HTML literal links resolve to a
  **published** local route. Draft sections are excluded.
- Referenced local image and downloadable files exist in `public/` (or `out/`
  with the `--out` check). External image/URL HTTP status is not fetched.
- Published articles have traceable sources, `lastVerified`, meaningful
  title/description and no placeholder/example domains or review text.
- Home navigation, CTA links and featured content do not reference
  unpublished pages when `publishing.enabled` is true.
- Every previously indexed URL still exists or has a direct 301/308 redirect.
- Redirect sources do not conflict with active pages; chains and loops fail.
- HTML export has real `index.html` for all published routes and a canonical
  for indexed routes; noindex remains on disabled locales.
- Sitemap XML contains exactly the current indexed route inventory.
- Hreflang does not advertise unindexed locales or absent local pages.

Inline Markdown and literal HTML/JSX references are audited. Dynamic MDX
expressions, in-page anchor fragments, remote page HTTP responses and factual
correctness still require manual review. A successful audit does not prove
Google indexing or content accuracy.

## Register a new site before the FIRST production release

1. Initialize and write reviewed content normally.
2. Set `publishing.enabled: true` once the article and legal pages are ready.
3. Run `npm run check:site`, `npm run check:content`.
4. Run `npm run seo:record-routes`. It appends all current indexed paths to
   `config/route-registry.json` and **never deletes old paths**.
5. Inspect the diff, commit the registry, then run `npm run check:seo`.
6. Build locally, run `npm run verify:cloudflare-static`, and manually deploy.

## When changing a URL or archiving an indexed page

**Do not delete published content or old registry entries.** Prefer to keep
the original URL. If a rename is necessary, map the old URL to an available
equivalent new page in `config/redirects.json`:

```json
[
  { "from": "/guides/old-boss/", "to": "/bosses/new-boss/", "status": 301 }
]
```

Do not create a redirect to a draft, a chained redirect, another site, or a
404. Cloudflare receives the rules in `out/_redirects` after a static build.
Cloudflare Static Assets currently allows 2,000 static redirects in one file.
This template reserves three English alias rules. For large migrations use
Cloudflare Bulk Redirects and separately document/validate them.

Run `npm run seo:record-routes` again after **adding** newly indexed pages,
so they are protected in future releases. This operation does not overwrite
existing entries. Review and commit changes with the site.

## Before/after local commands

```bash
npm run check:site
npm run check:content
npm run test:seo
npm run check:seo
npm run build:cloudflare-static
npm run verify:cloudflare-static
```

By default preview/starter builds may issue warnings for example MDX but
remain `noindex`. In a published site, errors block the static build.
The `--out` audit checks HTML and sitemap without deploying to Cloudflare.
