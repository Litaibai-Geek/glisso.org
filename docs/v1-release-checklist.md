# T06 — Game Site Template V1 release checklist

Manual local delivery only: no GitHub Actions, no automatic deployment.
Source checks cannot prove Next.js output or Cloudflare CPU savings.

## 1. Create a new site

1. Create a new repo from game_mode, not an existing published wiki.
2. Copy config/game-site.example.json to config/my-game.json and fill in real details.
3. Run: npm run init:site -- --config config/my-game.json --dry-run
4. Run: npm run init:site -- --config config/my-game.json
5. Review site.config.json, data/game.json and the content site plan.
6. Research actual SEO intent and verified game information; keep starter MDX
   fixtures unreferenced and never publish them.

## 2. Editorial and SEO gates

1. Create researched MDX and manifest entries with real sources.
2. Publish only reviewed sections and articles; finish legal/privacy copy.
3. Verify game summaries before marking data/game.json verified/reviewed.
4. Set publishing.enabled=true only when source and legal copy is ready.
5. For the FIRST published release, run npm run seo:record-routes before
   npm run check:seo, review the route diff, and commit it.
6. Later, keep all registered historical URLs and add direct redirects
   if any formerly published URL is changed or archived.

Source-only commands:

```bash
npm run test:v1
npm run verify:v1:source
npm run check:site
npm run check:content
npm run check:seo
npm run check:types
```

## 3. Local build / static output verification

```bash
npm run build:cloudflare-static
npm run verify:cloudflare-static
```

The build produces search indexes and HTML/CSS/JS in out/. The verifier
checks static routes, search result URL inventories, robots, sitemap and
redirects. These commands are for your own local environment.

After an interrupted build with leftover backup files, run:

```bash
npm run restore:static-routes
```

Recovery refuses to overwrite any existing source file.

## 4. Static Cloudflare staging smoke

1. Start wrangler dev --config wrangler.static.jsonc --port 8787.
2. Run npm run verify:cloudflare-static:browser with Playwright Chromium.
3. Inspect root, About, category, article, 404, /en/ 308, RSS, robots,
   sitemap and /search-index/en.json.
4. Check search results and mobile menu in every enabled language.
5. Compare canonical/hreflang and inspect any unexpected 404s.
6. Check browser console, hydration, media, and third-party ad behavior.
7. Confirm no ads are enabled by default; review privacy/cookie settings.

## 5. Production and acceptance

Deploy out/ manually as Cloudflare Static Assets with no Worker main script.
Measure real Cloudflare Worker invocation/CPU changes after a staging rollout;
do not infer a percentage of savings from these source checks.
Never apply the initializer directly to the six existing production game sites:
each migration needs a route registry, explicit redirects and staging checks.

V1 source readiness requires: safe initialization, noindex drafts,
published-only routes/search/sitemaps, locale-safe links, history redirects,
no placeholder sources, and no advertising enabled by default.
V1 production readiness additionally requires actual static build and browser
validation on the target site; those steps are pending user execution.
