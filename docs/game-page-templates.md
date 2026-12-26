# T03: Structured game pages (static, optional)

`game_mode` keeps its current article URL, content manifest and MDX renderer.
Structured game data is an **optional panel inside an existing MDX article**.
These JSON records never generate URLs, sitemaps or SEO metadata by themselves.

## Supported types

| Manifest `pageType` | JSON `kind` | Key fields |
| --- | --- | --- |
| `boss` | `boss` | location, weaknesses, phases, rewards |
| `weapon` | `weapon` | category, rarity, stats, acquisition, upgrades |
| `character` | `character` | role, abilities, unlockMethods |
| `codes` | `codes` | redeem codes, reward, status, lastChecked |
| `tier-list` | `tier-list` | criteria, tier, reason for each entry |

## How to create one page

1. Create a **real researched article** in the existing manifest, e.g.
   `content/generated/content-manifest.json` with `slug: first-boss`,
   `section: bosses`, `pageType: boss`, and initially `status: draft`.
2. Create English article `content/generated/articles/first-boss.mdx`
   with reviewed facts, title, date, author and actual source URLs.
3. Copy `data/examples/boss.json` to `data/pages/en/boss/first-boss.json`.
   Change `slug` to `first-boss` and replace **all** placeholders.
4. Set the JSON `gameVersion`, `lastVerified`, `sources` and related fields.
   Keep `reviewStatus: draft` until facts are independently reviewed.
5. Review article MDX and structured data together. After confirming real
   sources, set `reviewStatus: reviewed`; mark its section and article as
   `published` only when ready.
6. Run `npm run check:content`, `npm run test` and eventually build static
   assets using `npm run build:cloudflare-static` on your own machine.

## Locale safety

Non-English data belongs at `data/pages/<locale>/<kind>/<slug>.json`.
For example, `data/pages/ja/boss/example-boss.json`. The `slug` and `locale`
must match the **same locale's manifest**. Do not copy English data into
other languages as a substitute for local research.

## Safety and compatibility

- `data/examples/` contains **fictional placeholder fixtures**, never shipped
  as active game facts or pages.
- A file under `data/pages/` without an exact matching manifest entry fails
  validation. Invalid JSON, wrong kind, locale or slug also fails.
- When `publishing.enabled` is true, structured data attached to published
  articles must be `reviewed` with real HTTP(S) source URLs. Reserved
  `example.*` source domains are rejected.
- A legacy MDX article has no JSON record, so it renders exactly as before.
  Existing URLs, canonical, hreflang and sitemap are unchanged.
- Data is loaded from the filesystem during **static build only**. No
  Cloudflare Worker or database lookup is required at request time.
- If a `boss` or other specialized page has not yet been researched, it may
  remain a plain MDX page; a JSON panel is optional and never fabricated.
- Codes require individual `lastChecked` dates. Mark uncertain codes
  `unverified`, not `active`.
- Tier lists require version-specific methodology and item-level reasoning.
- This phase does not add an admin backend, automatic fact generation or
  autonomous content publishing.

## Production check

`npm run check:content` validates game data files together with existing
published MDX content. The existing SEO pipeline and indexing gate remain
the source of truth. New localized UI labels are translations of **interface
labels**, not localization of any game facts or user search-intent pages.
