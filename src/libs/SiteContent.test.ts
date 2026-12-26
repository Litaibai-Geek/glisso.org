import { describe, expect, it } from "vitest"
import { SiteConfig, SiteConfigSchema } from "@/config/SiteConfig"
import {
  getLocaleRobots,
  getSitePlan,
  isIndexedLocale,
  isSiteConfigured,
  localizedPath,
  shouldIndexLocale,
  validateGeneratedContent,
} from "@/libs/SiteContent"
import {
  ArticleFrontmatterSchema,
  ManifestEntrySchema,
} from "@/libs/SiteContentSchema"

describe("localizedPath", () => {
  it("keeps the default locale path", () => {
    expect(localizedPath("/guides/", "en")).toBe("/guides/")
  })

  it("prefixes a non-default locale path", () => {
    expect(localizedPath("/guides/", "ja")).toBe("/ja/guides/")
  })

  it("keeps an external URL unchanged", () => {
    expect(localizedPath("https://example.com/source", "ja")).toBe(
      "https://example.com/source",
    )
  })
})

describe("indexing", () => {
  it("keeps untranslated locales out of the index", () => {
    expect(isIndexedLocale("ja")).toBe(false)
  })

  it("keeps an unconfigured site out of the index", () => {
    expect(isSiteConfigured()).toBe(false)
    expect(shouldIndexLocale("en")).toBe(false)
    expect(getLocaleRobots("en")).toEqual({ index: false, follow: true })
  })
})

describe("localized content", () => {
  it("loads the dedicated French content plan", () => {
    expect(getSitePlan("fr").site.locale).toBe("fr")
  })

  it("validates every enabled locale in the starter template", () => {
    expect(() => validateGeneratedContent()).not.toThrow()
  })
})

describe("SiteConfigSchema", () => {
  it("requires publishing details before enabling indexing", () => {
    const configuredSite = {
      ...SiteConfig,
      publishing: { enabled: true },
      site: {
        ...SiteConfig.site,
        url: "https://guides.example.com",
        contactEmail: "editor@guides.example.com",
      },
      seo: {
        ...SiteConfig.seo,
        home: {
          title: "Guides and reference information",
          description: "Reviewed guides and reference information.",
        },
      },
      localized: {
        en: {
          seo: {
            home: {
              title: "Guides and reference information",
              description: "Reviewed guides and reference information.",
            },
            about: {},
            contact: {},
            privacy: {},
            editorialPolicy: {},
          },
          navigation: { label: "Guides", items: [] },
          legal: SiteConfig.legal,
          pages: {
            about: {
              title: "About",
              description: "About this site.",
              paragraphs: ["About this site."],
            },
            contact: {
              title: "Contact",
              description: "Contact this site.",
              paragraphs: ["Contact this site."],
            },
            privacy: {
              title: "Privacy",
              description: "Privacy details.",
              paragraphs: ["Privacy details."],
            },
            editorialPolicy: {
              title: "Editorial policy",
              description: "Editorial details.",
              paragraphs: ["Editorial details."],
            },
          },
        },
      },
    }

    expect(SiteConfigSchema.safeParse(configuredSite).success).toBe(true)
    expect(
      SiteConfigSchema.safeParse({
        ...configuredSite,
        site: { ...configuredSite.site, url: undefined },
      }).success,
    ).toBe(false)
    expect(
      SiteConfigSchema.safeParse({ ...configuredSite, localized: {} }).success,
    ).toBe(false)
  })
})

describe("ManifestEntrySchema", () => {
  it("rejects an uppercase article slug", () => {
    const entry = {
      slug: "starter-guide",
      translationKey: "starter-guide",
      title: "Starter guide",
      section: "guides",
      url: "/guides/starter-guide/",
      primaryKeyword: "starter guide",
      secondaryKeywords: [],
      playerQuestion: "How does the starter guide work?",
      intent: "informational",
      pageType: "guide",
      contentRole: "primary",
      parentSlug: null,
      priority: "high",
      status: "draft",
      evidenceSourceIds: [],
      relatedSlugs: [],
      pinned: false,
    }

    expect(ManifestEntrySchema.safeParse(entry).success).toBe(true)
    expect(
      ManifestEntrySchema.safeParse({ ...entry, slug: "Starter-Guide" })
        .success,
    ).toBe(false)
    expect(
      ManifestEntrySchema.safeParse({ ...entry, translationKey: undefined })
        .success,
    ).toBe(false)
  })
})

describe("ArticleFrontmatterSchema", () => {
  it("rejects a non-HTTP source URL", () => {
    const frontmatter = {
      title: "Starter guide",
      description: "A reviewed starter guide.",
      author: "Editor",
      datePublished: "2026-08-23",
      sources: [{ title: "Official source", url: "ftp://example.com/source" }],
    }

    expect(ArticleFrontmatterSchema.safeParse(frontmatter).success).toBe(false)
  })
})
