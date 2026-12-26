# Cloudflare static-assets export

This is an **opt-in build only**, not a deployment. Normal OpenNext builds are
unchanged. Do not switch production without staging browser checks.

## Build

Use Node.js 24 and npm:

1. Run npm ci (only if dependencies are not already installed)
2. Run npm run check:site, then npm run check:types
3. Run npm run check:content
4. Run npm run build:cloudflare-static
5. Run npm run verify:cloudflare-static
6. Optionally preview with npx wrangler@4 dev --config wrangler.static.jsonc

The wrapper temporarily removes the runtime Proxy and IndexNow API during the
static build and restores them in a finally block. Do not run two builds in the
same checkout concurrently. Generated static files reside in out/.

## How URLs and SEO remain compatible

Default English pages are generated under /en/ by Next.js and relocated into
/ at build time. This retains existing /, /about/ and /section/slug/ URLs.
Other locales remain under their language prefixes (for example /ja/).
Cloudflare _redirects sends old /en/* aliases to the unprefixed canonical URLs.

The site's existing metadata, robots and sitemap generators remain unchanged.
RSS is precomputed at build time. If INDEXNOW_KEY is provided during the build,
its root verification text file is generated as a static asset. All content
links use full document navigations in this mode rather than a middleware-
dependent client router. Image optimization is disabled only in this mode.

Cloudflare serves index.html under trailing-slash routes with a true 404 for
unknown paths. Wrangler has only an assets.directory, without main or a
Worker script, with run_worker_first false. Never select SPA fallback.

## Gate before production

On a staging Worker/domain, verify homepage, category, article, non-default
locale, 404, /en/ redirects, RSS, robots, sitemap, canonical and hreflang.
Check browser navigation, language switcher, page console, ad scripts and
client hydration; confirm no URLs disappeared. This source build cannot prove
that actual CDN requests bypass Worker or quantify savings without staging
metrics from Cloudflare.

Sites with runtime APIs or user-specific SSR should retain OpenNext or split
their dynamic features into a separate Worker. Every production site needs its
own name/domain config and deliberate manual deployment.

## Browser smoke (with Cloudflare Wrangler preview)

After build and verification, open another terminal and run
'npx wrangler@4 dev --config wrangler.static.jsonc --port 8787'.
Then run 'npm exec playwright -- install chromium' and
'npm run verify:cloudflare-static:browser'. Confirm the browser has no
hydration errors and all links, redirects, and locale switching work.

## T04 SEO publication gate

The static build checks URLs, local assets, sources and historical route preservation before Next.js. `npm run verify:cloudflare-static` compares exported HTML and sitemap with source routes. See `docs/seo-release-gate.md`. All work is local; GitHub Actions are not used.

## T06 safety update

Static preflight gates now finish before the build wrapper temporarily hides
runtime-only route files. An interrupted Node/OS process can still leave files
named `*.static-export-disabled`; recover them with
`npm run restore:static-routes` before the next build (the restore tool refuses
to overwrite an existing source file). A separate manual preview checklist
is in `docs/v1-release-checklist.md`.
