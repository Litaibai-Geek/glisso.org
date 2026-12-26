# Generated content contract

English content lives directly in `content/generated/`:

```text
content/generated/
  site-plan.json
  content-manifest.json
  articles/
    example-guide.mdx
```

Every `sections[]` item in `site-plan.json` and every entry in `content-manifest.json` must include `translationKey`, for example:

```json
{
  "slug": "starter-guide",
  "translationKey": "starter-guide",
  "section": "guides",
  "url": "/guides/starter-guide/"
}
```

The repository includes two sample sections and three clearly labelled test articles so local development can verify listing, article metadata, sources, and related-content layouts. They are deliberately excluded from search indexing. Replace them with the synchronized content plan, complete `SiteConfig`, and set `SiteConfig.publishing.enabled` to `true` only when the site is ready to publish.

Each translated locale lives in its own directory. The template includes empty plans for `ja`, `fr`, `de`, `es`, `pt-br`, `ko`, and `zh-tw`:

```text
content/generated/locales/ja/
  site-plan.json
  content-manifest.json
  articles/
    example-guide.mdx
```

The localized manifest and article files are the source of truth for that locale. Do not copy English content into a localized directory just to enable indexing.

Each section and article needs a lower-case `translationKey`. Use the same key only for true equivalents across languages; localized slugs and section slugs may differ. The template emits `hreflang` only for languages that contain the same translation key, so it never advertises a missing translated URL.

To add a translated article, keep the same slug only when it is the equivalent page, add its localized manifest record, and create `content/generated/locales/<locale>/articles/<slug>.mdx`. Each locale can instead use its own sections and slugs when the search intent differs.

## Article frontmatter

Every published article should provide the following fields. `seoTitle` and `seoDescription` override the visible title and description only in metadata.

```yaml
---
title: Visible article title
description: Visible article summary
seoTitle: Search result title
seoDescription: Search result description
author: Editor name
datePublished: 2026-08-23
dateModified: 2026-08-23
lastVerified: 2026-08-23
sources:
  - title: Official source title
    url: https://publisher.example/news
    datePublished: 2026-08-20
---
```

Before adding a locale to `SiteConfig.i18n.indexedLocales`, synchronize its site plan, manifest, and every indexable article into its locale directory. The runtime validates JSON schemas, lower-case slugs and URLs, section references, and required metadata for published MDX articles; invalid generated content fails fast instead of rendering partial pages.

Run `npm run check:content` after changing generated files. It validates every enabled locale, including locales that are not indexed yet.

## Optional structured game data (T03)

The original MDX + manifest URL remains the source of truth. For a reviewed
`boss`, `weapon`, `character`, `codes`, or `tier-list` manifest `pageType`,
you may add `data/pages/<locale>/<pageType>/<slug>.json`. This adds a
localized, structured panel **within the existing article URL**.

JSON must match its manifest slug, locale and pageType. Game-version metadata,
verification date and source URLs are required. See
`docs/game-page-templates.md` and the **unpublished** JSON examples in
`data/examples/`. No pages or SEO URLs are generated directly from JSON.

When publishing is enabled, structured records attached to published articles
must be reviewed and must not cite example placeholder domains. Ordinary MDX
articles continue working without a JSON record.
