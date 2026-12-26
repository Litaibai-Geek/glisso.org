# T05 — Game homepage, offline search, and ad providers

## Homepage presets (new sites only)

The initializer now emits homepage modules in `content/generated/site-plan.json`:
`hero`, `search`, `game-overview`, `game-hubs`. Existing repositories with their
own homepage modules stay unchanged. The homepage module schema also accepts
these types, so you can enable them individually on an existing site.

`game-hubs` lists **published sections only** and only counts published
articles in those sections. A new site initialized with draft sections has no
indexed category landing pages until editorial review.

`game-overview` is hidden unless `data/game.json` has verified game facts:
`verified: true`, `reviewStatus: reviewed`, real sources and `lastVerified`.
For example, after checking the publisher's website:

```json
{
  "name": "Verified Game",
  "genre": "action-rpg",
  "status": "upcoming",
  "platforms": ["PC"],
  "officialUrl": "https://publisher.example-game-domain.com/",
  "verified": true,
  "reviewStatus": "reviewed",
  "lastVerified": "2026-10-28",
  "sources": [{ "title": "Developer announcement", "url": "https://publisher.example-game-domain.com/news" }]
}
```

The above domain is only illustrative: replace it with actual verified source URLs.
Do not mark a game `verified` merely to show the panel.

## Static, locale-aware article search

Run `npm run build:search-index` after changing article manifests/MDX,
or let `npm run dev` / `npm run build-local` do this automatically.
During a Cloudflare static build the index is generated before Next.js;
the JSON files are copied to `out/search-index/`. The generator writes
`public/search-index/<locale>.json`, which is ignored by Git.

Each index contains **published article URLs in published sections only**.
Fields are title, description, section, page type and keywords—not entire
MDX bodies. The homepage offers an optional category filter; the header
includes compact search on medium/large screens. Search runs in-browser
with a lazy JSON fetch, maximum 12 visible results and no remote service.
Results link only to the current locale's published article paths.
Adding content or localizing a page requires rebuilding and redeploying.

## Ads: AdSense or Adsterra

All advertising is **disabled** by default. `src/config/site.config.json`
keeps one selected provider at a time. The existing AdSense slots are
backwards-compatible. Example Adsterra configuration (do not copy sample URLs
to a real site):

```json
{
  "ads": {
    "enabled": true,
    "provider": "adsterra",
    "slots": {},
    "adsterra": {
      "popunderUrl": "https://pl00000000.profitableratecpmnetwork.com/REPLACE.js",
      "socialBarUrl": "https://pl00000001.profitableratecpmnetwork.com/REPLACE.js",
      "nativeBannerUrl": "https://pl00000002.profitableratecpmnetwork.com/REPLACE/invoke.js",
      "nativeContainerId": "container-REPLACE",
      "nativePlacement": "article-before-related"
    }
  }
}
```

Only official Adsterra HTTPS script domains are accepted by the configuration
schema. Populate exact scripts and the matching Native Banner container ID
from the Adsterra publisher dashboard—never reuse another site's IDs.
Both AdSense and Adsterra scripts load only after explicit advertising
consent, tracked separately from the older analytics-only preference. Native
Banner is shown at exactly one chosen placement; existing AdSense sites
keep their prior loading behavior.

Update your site's privacy notice and obey consent laws, provider policies,
child-safety restrictions and ad platform rules applicable to your audience.
The starter consent controls are not a complete certified CMP or TCF solution.
Never assume third-party scripts are safe to load merely because an opt-in
flag was configured. Verify provider approval and behavior on a staging site.

## Manual checks

```bash
npm run test:init-site
npm run test:search-index
npm run build:search-index
npm run check:site
npm run check:content
npm run check:seo
npm run build:cloudflare-static
npm run verify:cloudflare-static
```

No GitHub Actions builds and no deployment changes are introduced.

