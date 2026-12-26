# Site configuration

For a new site run `npm run init:site -- --config ./config/my-game.json` on an untouched starter; see `docs/quick-start-game-site.md`. The site shell now lives in `src/config/site.config.json` and is validated by `SiteConfigSchema`. Do not modify TypeScript for ordinary site settings.
Generated `content/generated/site-plan.json` still controls the topic, homepage modules, sections, and articles.

## Required values

- `site.name`, `site.description`, and `site.cookieKey`
- `site.url`, `site.contactEmail`, and `seo.home` title/description before enabling publishing
- `brand.logo`, `brand.favicon`, and the three brand colors
- `localized.<locale>` for every language added to `indexedLocales`, including localized homepage SEO, navigation, footer, legal links, and the four static-page bodies
- `navigation.items` and `legal` are starter fallbacks only; do not rely on them for an indexed multilingual site

## Ads

Advertising is off by default. To enable AdSense, set `ads.enabled` to `true`, provide a `clientId`, and configure only the placements that should display an ad.

```ts
ads: {
  enabled: true,
  provider: 'adsense',
  clientId: 'ca-pub-1234567890123456',
  slots: {
    'home-after-hero': { slotId: '1234567890', minHeight: 280 },
    'article-before-related': { slotId: '9876543210', minHeight: 280 },
  },
}
```

Each placement reserves its configured height to avoid layout shift. Review the site's privacy and consent text before enabling advertising.

## Languages

`i18n.locales`, `defaultLocale`, and `localePrefix` control Next.js routing. The template ships English as the default root locale and supports Japanese, French, German, Spanish, Brazilian Portuguese, Korean, and Traditional Chinese through locale-prefixed URLs. `i18n.indexedLocales` controls which locales appear in the sitemap and `hreflang` metadata.

Before adding a non-English locale to `indexedLocales`, provide reviewed localized article content and metadata for every indexed page, then add its `localized.<locale>` configuration. Do not index an English article under a translated URL. Sections and articles use `translationKey` to connect equivalent pages across locales; only existing equivalents receive `hreflang` links.

## Localized shell and policy copy

Add one `localized.<locale>` object for every indexed language. The following abbreviated English object shows the required shape; create a reviewed version for each indexed locale.

```ts
localized: {
  en: {
    seo: {
      home: { title: 'Example guides', description: 'Reviewed example guides.' },
      about: {}, contact: {}, privacy: {}, editorialPolicy: {},
    },
    navigation: { label: 'Guides', items: [{ label: 'Starter guide', href: '/guides/starter-guide/' }] },
    legal: {
      links: [{ label: 'Privacy', href: '/privacy/' }],
      cookieSettingsLabel: 'Cookie settings',
      footerDescription: 'Independent reference information.',
      copyrightSuffix: 'All rights reserved.',
    },
    pages: {
      about: { title: 'About', description: 'About this site.', paragraphs: ['Explain the site owner and purpose.'] },
      contact: { title: 'Contact', description: 'Contact the editorial team.', paragraphs: ['State how corrections are handled.'] },
      privacy: { title: 'Privacy', description: 'Privacy information.', paragraphs: ['List cookies, analytics, ads, and applicable jurisdiction.'] },
      editorialPolicy: { title: 'Editorial policy', description: 'How content is maintained.', paragraphs: ['Describe sources, reviews, updates, and commercial disclosures.'] },
    },
  },
},
```

## SEO metadata

`SiteConfig.localized.<locale>.seo` configures language-specific homepage and static-page metadata. `SiteConfig.seo` remains the unconfigured starter fallback and holds the default social image. Generated site plans can set `site.seoTitle` and `site.seoDescription`; sections can set `seoTitle` and `seoDescription`; article MDX frontmatter can set `seoTitle` and `seoDescription`.

See `content/README.md` for the locale directory structure and required article frontmatter, including author, publishing dates, verification dates, and public sources.

## Publishing gate

The starter content is intentionally not indexable. Before a production launch, set `SiteConfig.publishing.enabled` to `true`; the Zod configuration contract then requires a canonical site URL, public contact email, localized shell/legal configuration, and homepage SEO title and description for every indexed locale. It also requires each indexed locale to contain at least one valid published article. Keep the flag disabled for preview, demo, or incomplete sites.

Run `npm run check:content` before every build. It validates all enabled locale plans, manifests, published MDX frontmatter, and cross-language translation keys.
