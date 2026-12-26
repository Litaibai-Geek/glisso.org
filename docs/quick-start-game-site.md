# Quick start: game_mode T01 + T02

Create a **new repository from this starter**, then supply game details. The
initializer rejects existing sites, published content, changed sample MDX, and non-starter manifests.
Do not run it on any of your existing published game wikis.

## New site workflow

1. Copy `config/game-site.example.json` to `config/my-game.json` and edit
   site name, domain, game name, genre, short description and optional metadata.
2. Preview without changing anything:
   `npm run init:site -- --config ./config/my-game.json --dry-run`
3. Initialize the new site:
   `npm run init:site -- --config ./config/my-game.json`
4. Review `src/config/site.config.json`, `data/game.json`, and
   `content/generated/site-plan.json`. Replace logo and favicon.
5. Research real game search intent, create MDX and manifest records,
   mark reviewed sections as `published`, and provide real article sources.
6. Replace `[REVIEW REQUIRED]` legal/editorial placeholders.
7. Check: `npm run test:init-site`, `npm run check:site`,
   `npm run check:content`, and `npm run check:types`.
8. Only after content and legal text are reviewed, set
   `publishing.enabled` to `true` in `site.config.json`.
9. Manually build/deploy `out/` to Cloudflare using
   `npm run build:cloudflare-static`. Production deployment is not automated.

Supported profile presets: `action-rpg`, `simulation`, `live-service`.
These generate **draft categories only**, not fake gameplay articles or
verified facts. The home page is a draft and the entire site is noindex.
The initializer leaves sample MDX files physically on disk, but removes
their references from the new manifest, so no sample routes are published.

## Content and config sources

- `src/config/site.config.json` — brand, SEO and site publishing settings.
- `content/generated/site-plan.json` — homepage and game category plan.
- `content/generated/content-manifest.json` — reviewed article URLs.
- `data/game.json` — game metadata seed for later specialized templates.

English launch only for now. All eight existing locale codes remain supported
by the engine, but each additional language requires reviewed local content.
Do not turn untranslated or generated drafts into indexable pages.

Updates to already-live sites should preserve their original routes.
The new-site initializer is intentionally not a migration tool.
Local checks are performed by the operator, not GitHub Actions.

## Optional specialized articles (T03)

After initializing a game, add researched MDX articles as before. If a page
needs structured boss, weapon, character, codes, or tier-list facts, follow
`docs/game-page-templates.md` and keep the JSON under `data/pages/en/`.
This does not change any existing article URL or require a database.

## T05: homepage, client-side search and optional ads

New site initialization now adds `search`, `game-overview`, and `game-hubs`
to the homepage plan. Draft sections and unreviewed game information are not
shown as verified facts. Search indexes are generated from published MDX
content before `next dev` and `next build`. No API, database or Worker is used
at request time. Configure ads (disabled by default) using the T05 guide:
`docs/game-home-search-ads.md`.
