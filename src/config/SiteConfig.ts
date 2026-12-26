import * as z from "zod"
import siteConfig from "./site.config.json"

export const supportedLocaleCodes = [
  "en",
  "ja",
  "fr",
  "de",
  "es",
  "pt-br",
  "ko",
  "zh-tw",
] as const

export type SupportedLocaleCode = typeof supportedLocaleCodes[number]
export type SupportedLocale = string

export const supportedLocales = [
  { code: "en", label: "English" },
  { code: "ja", label: "\u65e5\u672c\u8a9e" },
  { code: "fr", label: "Fran\u00e7ais" },
  { code: "de", label: "Deutsch" },
  { code: "es", label: "Espa\u00f1ol" },
  { code: "pt-br", label: "Portugu\u00eas (Brasil)" },
  { code: "ko", label: "\ud55c\uad6d\uc5b4" },
  { code: "zh-tw", label: "\u7e41\u9ad4\u4e2d\u6587" },
] as const

const adPlacements = [
  "home-after-hero",
  "section-after-header",
  "article-before-related",
] as const

export type AdPlacement = typeof adPlacements[number]

const seoPageSchema = z
  .object({
    title: z.string().trim().min(1).optional(),
    description: z.string().trim().min(1).optional(),
  })
  .strict()

const navigationItemSchema = z
  .object({
    label: z.string().trim().min(1),
    href: z.string().trim().min(1),
  })
  .strict()

const adsterraScriptSchema = z.url().refine((value) => {
  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase()
    return url.protocol === "https:" && !url.username && !url.password &&
      (host === "profitableratecpmnetwork.com" ||
       host.endsWith(".profitableratecpmnetwork.com") ||
       host === "adsterra.com" || host.endsWith(".adsterra.com"))
  } catch { return false }
}, { message: "Use an HTTPS script URL from an official Adsterra domain." })

const adsterraSchema = z.object({
  popunderUrl: adsterraScriptSchema.optional(),
  socialBarUrl: adsterraScriptSchema.optional(),
  nativeBannerUrl: adsterraScriptSchema.optional(),
  nativeContainerId: z.string().regex(/^container-[a-zA-Z0-9_-]+$/u).optional(),
  nativePlacement: z.enum(adPlacements).optional(),
}).strict()

const adSlotSchema = z
  .object({
    slotId: z.string().trim().min(1),
    minHeight: z.number().int().positive(),
  })
  .strict()

const legalPageSchema = z
  .object({
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    paragraphs: z.array(z.string().trim().min(1)).min(1),
  })
  .strict()

const localizedSiteConfigSchema = z
  .object({
    seo: z
      .object({
        home: seoPageSchema,
        about: seoPageSchema,
        contact: seoPageSchema,
        privacy: seoPageSchema,
        editorialPolicy: seoPageSchema,
      })
      .strict()
      .optional(),
    navigation: z
      .object({
        label: z.string().trim().min(1),
        items: z.array(navigationItemSchema),
      })
      .strict()
      .optional(),
    legal: z
      .object({
        links: z.array(navigationItemSchema).min(1),
        cookieSettingsLabel: z.string().trim().min(1),
        footerDescription: z.string().trim().min(1),
        copyrightSuffix: z.string().trim().min(1),
      })
      .strict()
      .optional(),
    pages: z
      .object({
        about: legalPageSchema,
        contact: legalPageSchema,
        privacy: legalPageSchema,
        editorialPolicy: legalPageSchema,
      })
      .strict()
      .optional(),
  })
  .strict()

/** Validates the per-site configuration before the application renders. */
export const SiteConfigSchema = z
  .object({
    site: z
      .object({
        name: z.string().trim().min(1),
        description: z.string().trim().min(1),
        url: z.url().optional(),
        contactEmail: z.email().optional(),
        cookieKey: z.string().regex(/^[a-z0-9_]+$/u),
      })
      .strict(),
    publishing: z
      .object({
        enabled: z.boolean(),
      })
      .strict(),
    i18n: z
      .object({
        locales: z.array(z.enum(supportedLocaleCodes)).min(1),
        indexedLocales: z.array(z.enum(supportedLocaleCodes)),
        defaultLocale: z.enum(supportedLocaleCodes),
        localePrefix: z.enum(["always", "as-needed", "never"]),
      })
      .strict(),
    brand: z
      .object({
        logo: z.string().trim().min(1).optional(),
        favicon: z.string().trim().min(1).optional(),
        primaryColor: z.string().trim().min(1),
        primaryHoverColor: z.string().trim().min(1),
        primaryTextColor: z.string().trim().min(1),
      })
      .strict(),
    seo: z
      .object({
        home: seoPageSchema,
        about: seoPageSchema,
        contact: seoPageSchema,
        privacy: seoPageSchema,
        editorialPolicy: seoPageSchema,
        socialImage: z.string().trim().min(1).optional(),
      })
      .strict(),
    localized: z.partialRecord(
      z.enum(supportedLocaleCodes),
      localizedSiteConfigSchema,
    ),
    navigation: z
      .object({
        label: z.string().trim().min(1),
        items: z.array(navigationItemSchema),
      })
      .strict(),
    legal: z
      .object({
        links: z.array(navigationItemSchema).min(1),
        cookieSettingsLabel: z.string().trim().min(1),
        footerDescription: z.string().trim().min(1),
        copyrightSuffix: z.string().trim().min(1),
      })
      .strict(),
    analytics: z
      .object({
        googleAnalyticsEnabled: z.boolean(),
      })
      .strict(),
    ads: z
      .object({
        enabled: z.boolean(),
        provider: z.enum(["adsense", "adsterra"]),
        trafficRatio: z.number().min(0).max(1).optional(),
        adsterra: adsterraSchema.optional(),
        clientId: z.string().trim().min(1).optional(),
        slots: z
          .object({
            "home-after-hero": adSlotSchema.optional(),
            "section-after-header": adSlotSchema.optional(),
            "article-before-related": adSlotSchema.optional(),
          })
          .strict(),
      })
      .strict(),
  })
  .strict()
  .superRefine((value, context) => {
    if (!value.i18n.locales.includes(value.i18n.defaultLocale)) {
      context.addIssue({
        code: "custom",
        message: "The default locale must be enabled.",
        path: ["i18n", "defaultLocale"],
      })
    }

    if (!value.i18n.indexedLocales.includes(value.i18n.defaultLocale)) {
      context.addIssue({
        code: "custom",
        message: "The default locale must be indexed.",
        path: ["i18n", "indexedLocales"],
      })
    }

    for (const locale of value.i18n.indexedLocales) {
      if (!value.i18n.locales.includes(locale)) {
        context.addIssue({
          code: "custom",
          message: "Indexed locales must also be enabled.",
          path: ["i18n", "indexedLocales"],
        })
      }
    }

    if (!value.publishing.enabled) {
      return
    }

    if (!value.site.url) {
      context.addIssue({
        code: "custom",
        message: "A published site needs a canonical URL.",
        path: ["site", "url"],
      })
    }

    if (!value.site.contactEmail) {
      context.addIssue({
        code: "custom",
        message: "A published site needs a contact email.",
        path: ["site", "contactEmail"],
      })
    }

    if (!value.seo.home.title) {
      context.addIssue({
        code: "custom",
        message: "A published site needs a homepage SEO title.",
        path: ["seo", "home", "title"],
      })
    }

    if (!value.seo.home.description) {
      context.addIssue({
        code: "custom",
        message: "A published site needs a homepage SEO description.",
        path: ["seo", "home", "description"],
      })
    }

    for (const locale of value.i18n.indexedLocales) {
      const localized = value.localized[locale]
      if (
        !localized?.seo ||
        !localized.navigation ||
        !localized.legal ||
        !localized.pages
      ) {
        context.addIssue({
          code: "custom",
          message:
            "Every indexed locale needs localized SEO, navigation, legal, and page content.",
          path: ["localized", locale],
        })
      }

      if (!localized?.seo?.home.title || !localized.seo.home.description) {
        context.addIssue({
          code: "custom",
          message:
            "Every indexed locale needs a localized homepage SEO title and description.",
          path: ["localized", locale, "seo", "home"],
        })
      }
    }

    for (const locale of value.i18n.indexedLocales) {
      const pages = value.localized[locale]?.pages
      for (const page of Object.values(pages ?? {})) {
        if (page.paragraphs.some((paragraph) => paragraph.includes("[REVIEW REQUIRED]"))) {
          context.addIssue({
            code: "custom",
            message: "Review legal and editorial placeholder copy before publishing.",
            path: ["localized", locale, "pages"],
          })
          break
        }
      }
    }

    if (value.ads.enabled && value.ads.provider === "adsense") {
      if (!value.ads.clientId || !Object.values(value.ads.slots).some(Boolean)) {
        context.addIssue({
          code: "custom",
          message: "Enabled AdSense needs a client ID and at least one slot.",
          path: ["ads"],
        })
      }
    }
    if (value.ads.enabled && value.ads.provider === "adsterra") {
      const data = value.ads.adsterra
      if (!data || !(data.popunderUrl || data.socialBarUrl || data.nativeBannerUrl)) {
        context.addIssue({
          code: "custom",
          message: "Enabled Adsterra needs at least one script URL.",
          path: ["ads", "adsterra"],
        })
      }
      if (Boolean(data?.nativeBannerUrl) !== Boolean(data?.nativeContainerId) ||
          (data?.nativeBannerUrl && !data.nativePlacement)) {
        context.addIssue({
          code: "custom",
          message: "Native Banner needs URL, container ID and placement together.",
          path: ["ads", "adsterra"],
        })
      }
    }
  })

export type SiteConfigValue = z.infer<typeof SiteConfigSchema>
type LocalizedSiteConfig = z.infer<typeof localizedSiteConfigSchema>
type LocalizedSitePages = Partial<NonNullable<LocalizedSiteConfig["pages"]>>

/** Per-site configuration, validated when the application starts. */
export const SiteConfig = SiteConfigSchema.parse(siteConfig)

const emptyLocalizedPages: LocalizedSitePages = {}

/** Narrows a route locale after next-intl has accepted the route. */
export function getSupportedLocale(locale: string): SupportedLocaleCode {
  const supportedLocale = supportedLocaleCodes.find(
    (candidate) => candidate === locale,
  )
  if (!supportedLocale) {
    throw new Error(`Unsupported locale: ${locale}`)
  }
  return supportedLocale
}

/** Returns the language-specific site shell configuration with starter fallbacks. */
export function getLocalizedSiteConfig(locale: string) {
  const localized = SiteConfig.localized[getSupportedLocale(locale)]

  return {
    seo: localized?.seo ?? SiteConfig.seo,
    navigation: localized?.navigation ?? SiteConfig.navigation,
    legal: localized?.legal ?? SiteConfig.legal,
    pages: localized?.pages ?? emptyLocalizedPages,
  }
}
