import fs from "node:fs"
import path from "node:path"
import matter from "gray-matter"
import readingTime from "reading-time"
import { SiteConfig } from "@/config/SiteConfig"
import type {
  SupportedLocale,
  SupportedLocaleCode,
} from "@/config/SiteConfig"
import { Env } from "@/libs/Env"
import { validateGamePageInventory } from "@/libs/GamePageContent"
import {
  ArticleFrontmatterSchema,
  ContentManifestSchema,
  SitePlanSchema,
} from "@/libs/SiteContentSchema"
import type {
  ArticleFrontmatter,
  ManifestEntry,
  SitePlan,
  SiteSection,
} from "@/libs/SiteContentSchema"

export type { ManifestEntry } from "@/libs/SiteContentSchema"

export type SiteArticle = {
  entry: ManifestEntry
  frontmatter: ArticleFrontmatter
  content: string
  readingTime: string
}

export type ArticleThumbnail = {
  src: string
  alt: string
}

const generatedDirectory = path.join(process.cwd(), "content", "generated")

function getContentLocale(locale: string): string {
  if (locale === SiteConfig.i18n.defaultLocale) {
    return locale
  }

  const localizedDirectory = path.join(generatedDirectory, "locales", locale)
  if (fs.existsSync(localizedDirectory)) {
    return locale
  }

  if (isIndexedLocale(locale)) {
    throw new Error(
      `Indexed locale has not been synchronized: ${localizedDirectory}`,
    )
  }

  return SiteConfig.i18n.defaultLocale
}

function getLocalizedDirectory(locale: string): string {
  const contentLocale = getContentLocale(locale)
  return contentLocale === SiteConfig.i18n.defaultLocale
    ? generatedDirectory
    : path.join(generatedDirectory, "locales", contentLocale)
}

function getContentFile(filename: string, locale: string): string {
  return path.join(getLocalizedDirectory(locale), filename)
}

function readJson(filename: string, locale: string): unknown {
  const file = getContentFile(filename, locale)
  if (!fs.existsSync(file)) {
    throw new Error(`Generated content is missing: ${file}`)
  }
  return JSON.parse(fs.readFileSync(file, "utf8"))
}

function formatContractIssues(
  issues: Array<{ message: string; path: PropertyKey[] }>,
): string {
  return issues
    .map(
      (issue) =>
        `${
          issue.path.length > 0 ? issue.path.join(".") : "root"
        }: ${issue.message}`,
    )
    .join("; ")
}

function parseSitePlan(locale: string): SitePlan {
  const parsed = SitePlanSchema.safeParse(readJson("site-plan.json", locale))
  if (!parsed.success) {
    throw new Error(
      `Invalid generated site plan: ${formatContractIssues(parsed.error.issues)}`,
    )
  }

  const contentLocale = getContentLocale(locale)
  if (parsed.data.site.locale !== contentLocale) {
    throw new Error(`Generated site plan locale must be ${contentLocale}.`)
  }

  const sectionSlugs = new Set<string>()
  const sectionTranslationKeys = new Set<string>()
  for (const section of parsed.data.sections) {
    if (sectionSlugs.has(section.slug)) {
      throw new Error(
        `Generated site plan contains a duplicate section slug: ${section.slug}.`,
      )
    }
    sectionSlugs.add(section.slug)

    if (sectionTranslationKeys.has(section.translationKey)) {
      throw new Error(
        `Generated site plan contains a duplicate section translation key: ${section.translationKey}.`,
      )
    }
    sectionTranslationKeys.add(section.translationKey)
  }

  return parsed.data
}

function parseManifest(locale: string): ManifestEntry[] {
  const parsed = ContentManifestSchema.safeParse(
    readJson("content-manifest.json", locale),
  )
  if (!parsed.success) {
    throw new Error(
      `Invalid generated content manifest: ${formatContractIssues(parsed.error.issues)}`,
    )
  }

  const plan = getSitePlan(locale)
  const sections = new Set(plan.sections.map((section) => section.slug))
  const entries = new Map<string, ManifestEntry>()
  const translationKeys = new Set<string>()

  for (const entry of parsed.data) {
    if (entries.has(entry.slug)) {
      throw new Error(
        `Generated content manifest contains a duplicate slug: ${entry.slug}.`,
      )
    }
    if (!sections.has(entry.section)) {
      throw new Error(
        `Article ${entry.slug} references an unknown section: ${entry.section}.`,
      )
    }
    if (entry.url !== `/${entry.section}/${entry.slug}/`) {
      throw new Error(
        `Article ${entry.slug} must use the path /${entry.section}/${entry.slug}/.`,
      )
    }
    entries.set(entry.slug, entry)

    if (translationKeys.has(entry.translationKey)) {
      throw new Error(
        `Generated content manifest contains a duplicate translation key: ${entry.translationKey}.`,
      )
    }
    translationKeys.add(entry.translationKey)
  }

  for (const entry of parsed.data) {
    if (entry.parentSlug && !entries.has(entry.parentSlug)) {
      throw new Error(
        `Article ${entry.slug} references an unknown parent slug: ${entry.parentSlug}.`,
      )
    }
    for (const relatedSlug of entry.relatedSlugs) {
      if (!entries.has(relatedSlug)) {
        throw new Error(
          `Article ${entry.slug} references an unknown related slug: ${relatedSlug}.`,
        )
      }
    }
  }

  return parsed.data
}

function removeDuplicateDocumentTitle(content: string): string {
  return content.replace(/^\s*#\s+[^\n]+\n+/, "")
}

/** Returns the generated article path for a locale and slug. */
function articlePath(slug: string, locale: string): string {
  return path.join(getLocalizedDirectory(locale), "articles", `${slug}.mdx`)
}

function validatePublishedArticle(
  entry: ManifestEntry,
  frontmatter: ArticleFrontmatter,
  file: string,
): void {
  if (entry.status !== "published") {
    return
  }

  const requiredFields = [
    ["title", frontmatter.title],
    ["description", frontmatter.description],
    ["author", frontmatter.author],
    ["datePublished", frontmatter.datePublished],
  ]

  for (const [field, value] of requiredFields) {
    if (!value) {
      throw new Error(
        `Published article ${entry.slug} is missing ${field} in ${file}.`,
      )
    }
  }

  if (!frontmatter.sources || frontmatter.sources.length === 0) {
    throw new Error(
      `Published article ${entry.slug} needs at least one source in ${file}.`,
    )
  }

  if (
    frontmatter.dateModified &&
    frontmatter.datePublished &&
    frontmatter.dateModified < frontmatter.datePublished
  ) {
    throw new Error(
      `Published article ${entry.slug} has a dateModified before datePublished in ${file}.`,
    )
  }

  if (
    frontmatter.lastVerified &&
    frontmatter.datePublished &&
    frontmatter.lastVerified < frontmatter.datePublished
  ) {
    throw new Error(
      `Published article ${entry.slug} has a lastVerified date before datePublished in ${file}.`,
    )
  }

  const sourceUrls = new Set<string>()
  for (const source of frontmatter.sources) {
    if (sourceUrls.has(source.url)) {
      throw new Error(
        `Published article ${entry.slug} has a duplicate source URL in ${file}.`,
      )
    }
    sourceUrls.add(source.url)
  }
}

export function getSitePlan(
  locale: string = SiteConfig.i18n.defaultLocale,
): SitePlan {
  return parseSitePlan(locale)
}

function getManifest(
  locale: string = SiteConfig.i18n.defaultLocale,
): ManifestEntry[] {
  return parseManifest(locale)
}

export function getPublishedEntries(
  locale: string = SiteConfig.i18n.defaultLocale,
): ManifestEntry[] {
  const publishedSections = new Set(
    getSitePlan(locale).sections.filter((section) => section.status === "published")
      .map((section) => section.slug),
  )
  const publishedEntries = getManifest(locale).filter(
    (entry) => entry.status === "published" && publishedSections.has(entry.section),
  )
  for (const entry of publishedEntries) {
    const file = articlePath(entry.slug, locale)
    if (!fs.existsSync(file)) {
      throw new Error(`Published article is missing: ${file}`)
    }
  }
  return publishedEntries
}

export function getSection(
  sectionSlug: string,
  locale: string = SiteConfig.i18n.defaultLocale,
): SiteSection | undefined {
  return getSitePlan(locale).sections.find(
    (section) => section.slug === sectionSlug && section.status === "published",
  )
}

export function getPublishedEntriesBySection(
  sectionSlug: string,
  locale: string = SiteConfig.i18n.defaultLocale,
): ManifestEntry[] {
  return getPublishedEntries(locale).filter(
    (entry) => entry.section === sectionSlug,
  )
}

export function getArticle(
  entry: ManifestEntry,
  locale: string = SiteConfig.i18n.defaultLocale,
): SiteArticle | undefined {
  const file = articlePath(entry.slug, locale)
  if (!fs.existsSync(file)) {
    return undefined
  }

  const parsed = matter(fs.readFileSync(file, "utf8"))
  const frontmatter = ArticleFrontmatterSchema.safeParse(parsed.data)
  if (!frontmatter.success) {
    throw new Error(
      `Invalid article frontmatter in ${file}: ${formatContractIssues(frontmatter.error.issues)}`,
    )
  }
  validatePublishedArticle(entry, frontmatter.data, file)

  const content = removeDuplicateDocumentTitle(parsed.content)
  return {
    entry,
    frontmatter: frontmatter.data,
    content,
    readingTime: readingTime(content).text,
  }
}

export function getArticleThumbnail(
  entry: ManifestEntry,
  locale: string = SiteConfig.i18n.defaultLocale,
): ArticleThumbnail | undefined {
  const article = getArticle(entry, locale)
  if (!article) {
    return undefined
  }

  const configuredImage = article.frontmatter.image
  if (typeof configuredImage === "string") {
    return { alt: entry.title, src: configuredImage }
  }
  if (configuredImage?.src) {
    return { alt: configuredImage.alt ?? entry.title, src: configuredImage.src }
  }

  const image = article.content.match(
    /!\[([^\]]*)\]\((https?:\/\/[^\s)]+|\/generated\/images\/[^\s)]+)\)/u,
  )
  const imageSource = image?.[2]
  if (!imageSource) {
    return undefined
  }

  return {
    alt: image[1] || entry.title,
    src: imageSource,
  }
}

export function getPublishedArticle(
  sectionSlug: string,
  slug: string,
  locale: string = SiteConfig.i18n.defaultLocale,
): SiteArticle | undefined {
  const entry = getPublishedEntries(locale).find(
    (candidate) => candidate.section === sectionSlug && candidate.slug === slug,
  )
  return entry ? getArticle(entry, locale) : undefined
}

export function getEntriesBySlug(
  slugs: string[],
  locale: string = SiteConfig.i18n.defaultLocale,
): ManifestEntry[] {
  const entries = new Map(
    getPublishedEntries(locale).map((entry) => [entry.slug, entry]),
  )
  return slugs.flatMap((slug) => {
    const entry = entries.get(slug)
    return entry ? [entry] : []
  })
}

export function getRelatedEntries(props: {
  entry: ManifestEntry
  locale?: string
  limit?: number
}): ManifestEntry[] {
  const locale = props.locale ?? SiteConfig.i18n.defaultLocale
  const limit = props.limit ?? 4
  const explicit = getEntriesBySlug(props.entry.relatedSlugs, locale)
  if (explicit.length >= limit) {
    return explicit.slice(0, limit)
  }

  const existing = new Set(explicit.map((item) => item.slug))
  const fallback = getPublishedEntries(locale).filter(
    (candidate) =>
      candidate.slug !== props.entry.slug &&
      candidate.section === props.entry.section &&
      !existing.has(candidate.slug),
  )
  return [...explicit, ...fallback].slice(0, limit)
}

function getSiteUrl(): string {
  const siteUrl =
    SiteConfig.site.url ??
    getSitePlan().site.siteUrl ??
    Env.NEXT_PUBLIC_SITE_URL
  if (siteUrl) {
    return siteUrl.replace(/\/$/u, "")
  }

  if (!SiteConfig.publishing.enabled || Env.NODE_ENV !== "production") {
    return Env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  }

  throw new Error(
    "Missing site URL in site-plan.json and NEXT_PUBLIC_SITE_URL.",
  )
}

export function getSiteName(): string {
  return SiteConfig.site.name || getSitePlan().site.name
}

export function getSiteDescription(): string | undefined {
  return SiteConfig.site.description || getSitePlan().site.description
}

export function getContactEmail(): string | undefined {
  return SiteConfig.site.contactEmail ?? getSitePlan().site.contactEmail
}

/** Validates every enabled locale before content is published or deployed. */
export function validateGeneratedContent(): void {
  const publishedEntryCount = new Map<SupportedLocale, number>()

  for (const locale of SiteConfig.i18n.locales) {
    if (locale !== SiteConfig.i18n.defaultLocale) {
      const localeDirectory = path.join(generatedDirectory, "locales", locale)
      if (!fs.existsSync(localeDirectory)) {
        throw new Error(
          `Enabled locale is missing its generated content directory: ${localeDirectory}`,
        )
      }
    }

    const entries = getPublishedEntries(locale)
    for (const entry of entries) {
      getArticle(entry, locale)
    }
    validateGamePageInventory(locale, getManifest(locale))
    publishedEntryCount.set(locale, entries.length)
  }

  if (!SiteConfig.publishing.enabled) {
    return
  }

  for (const locale of SiteConfig.i18n.indexedLocales) {
    if (!publishedEntryCount.get(locale)) {
      throw new Error(
        `Indexed locale needs at least one published article: ${locale}.`,
      )
    }
  }
}

export function isSiteConfigured(): boolean {
  if (!SiteConfig.publishing.enabled) {
    return false
  }

  validateGeneratedContent()
  return true
}

export function isIndexedLocale(locale: string): locale is SupportedLocaleCode {
  return SiteConfig.i18n.indexedLocales.some(
    (indexedLocale) => indexedLocale === locale,
  )
}

export function shouldIndexLocale(locale: string): boolean {
  return isSiteConfigured() && isIndexedLocale(locale)
}

export function localizedPath(url: string, locale: string): string {
  if (
    /^https?:\/\//u.test(url) ||
    SiteConfig.i18n.localePrefix === "never" ||
    locale === SiteConfig.i18n.defaultLocale
  ) {
    return url
  }

  const normalizedPath = url.startsWith("/") ? url : `/${url}`
  return `/${locale}${normalizedPath}`
}

export function absoluteUrl(
  url: string,
  locale: string = SiteConfig.i18n.defaultLocale,
): string {
  if (/^https?:\/\//u.test(url)) {
    return url
  }
  return `${getSiteUrl()}${localizedPath(url, locale)}`
}

export function getSeoAlternates(url: string, locale: string) {
  const languages = Object.fromEntries(
    SiteConfig.i18n.indexedLocales.map((indexedLocale) => [
      indexedLocale,
      absoluteUrl(url, indexedLocale),
    ]),
  )

  return {
    canonical: absoluteUrl(url, locale),
    languages: {
      ...languages,
      "x-default": absoluteUrl(url, SiteConfig.i18n.defaultLocale),
    },
  }
}

function getEquivalentEntry(
  entry: ManifestEntry,
  locale: SupportedLocale,
): ManifestEntry | undefined {
  return getPublishedEntries(locale).find(
    (candidate) => candidate.translationKey === entry.translationKey,
  )
}

function getEquivalentSection(
  section: SiteSection,
  locale: SupportedLocale,
): SiteSection | undefined {
  return getSitePlan(locale).sections.find(
    (candidate) => candidate.translationKey === section.translationKey && candidate.status === "published",
  )
}

function getEquivalentAlternates(props: {
  locale: string
  url: string
  resolveUrl: (locale: SupportedLocale) => string | undefined
}) {
  const languages = Object.fromEntries(
    SiteConfig.i18n.indexedLocales.flatMap((indexedLocale) => {
      const equivalentUrl = props.resolveUrl(indexedLocale)
      return equivalentUrl
        ? [[indexedLocale, absoluteUrl(equivalentUrl, indexedLocale)] as const]
        : []
    }),
  )
  const defaultUrl = props.resolveUrl(SiteConfig.i18n.defaultLocale)

  return {
    canonical: absoluteUrl(props.url, props.locale),
    languages: {
      ...languages,
      ...(defaultUrl
        ? {
            "x-default": absoluteUrl(defaultUrl, SiteConfig.i18n.defaultLocale),
          }
        : {}),
    },
  }
}

/** Returns hreflang alternates only for translated versions of an article that exist. */
export function getArticleSeoAlternates(entry: ManifestEntry, locale: string) {
  return getEquivalentAlternates({
    locale,
    url: entry.url,
    resolveUrl: (indexedLocale) =>
      getEquivalentEntry(entry, indexedLocale)?.url,
  })
}

/** Returns hreflang alternates only for translated versions of a section that exist. */
export function getSectionSeoAlternates(section: SiteSection, locale: string) {
  return getEquivalentAlternates({
    locale,
    url: `/${section.slug}/`,
    resolveUrl: (indexedLocale) => {
      const equivalent = getEquivalentSection(section, indexedLocale)
      return equivalent ? `/${equivalent.slug}/` : undefined
    },
  })
}

export function getLocaleRobots(locale: string) {
  return shouldIndexLocale(locale) ? undefined : { index: false, follow: true }
}

export function articleDate(article: SiteArticle): string | undefined {
  return article.frontmatter.dateModified ?? article.frontmatter.datePublished
}
