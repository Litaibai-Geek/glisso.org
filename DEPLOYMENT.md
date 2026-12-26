# Deployment handoff

For new game sites use `docs/quick-start-game-site.md` and `npm run check:site` before building. Cloudflare static resources should be built with `npm run build:cloudflare-static`, which outputs `out/`. Do not use GitHub Actions for builds; deployment is intentionally manual.

Deployment is intentionally not automated by this template. Complete the configuration and content checks locally before connecting the repository to your preferred host.

Before publishing, run:

```shell
npm run check:types
npm run check:content
npm run test
npm run lint
npm run build-local
```

Set `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_APP_URL` to the production canonical URL. When using IndexNow, set `INDEXNOW_KEY`; the application then serves the required `/{INDEXNOW_KEY}.txt` verification file.

After deployment, verify the canonical URL, locale routes, `robots.txt`, `sitemap.xml`, and `rss.xml`. Submit the sitemap through the relevant search-console products only after those checks pass.
