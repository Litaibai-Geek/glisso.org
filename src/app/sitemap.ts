import type { MetadataRoute } from "next"
import {
  absoluteUrl,
  getArticle,
  getPublishedEntries,
  getSitePlan,
  isSiteConfigured,
} from "@/libs/SiteContent"
import { SiteConfig } from "@/config/SiteConfig"

export const dynamic = "force-static"

export default function sitemap(): MetadataRoute.Sitemap {
  if (!isSiteConfigured()) {
    return []
  }

  return SiteConfig.i18n.indexedLocales.flatMap((locale) => {
    const plan = getSitePlan(locale)
    const fixedRoutes = [
      "/",
      "/tempo-test/",
      "/rhythm-trainer/",
      "/rhythm-ear-training/",
      "/about/",
      "/contact/",
      "/privacy/",
      "/terms/",
      "/editorial-policy/",
      ...plan.sections.filter((section) => section.status === "published")
        .map((section) => `/${section.slug}/`),
    ]
    const entries = getPublishedEntries(locale)

    return [
      ...fixedRoutes.map((url) => ({ url: absoluteUrl(url, locale) })),
      ...entries.map((entry) => {
        const article = getArticle(entry, locale)
        const lastModified =
          article?.frontmatter.dateModified ??
          article?.frontmatter.datePublished
        return lastModified
          ? {
              url: absoluteUrl(entry.url, locale),
              lastModified: new Date(lastModified),
            }
          : { url: absoluteUrl(entry.url, locale) }
      }),
    ]
  })
}
