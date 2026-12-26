import fs from "node:fs"
import path from "node:path"
import { GameInfoSchema, GamePageSchema, gamePageKinds } from "@/libs/GamePageSchema"
import type { GamePageData } from "@/libs/GamePageSchema"
import type { ManifestEntry } from "@/libs/SiteContentSchema"
import { SiteConfig } from "@/config/SiteConfig"

const pagesDirectory = path.join(process.cwd(), "data", "pages")
const kinds = new Set<string>(gamePageKinds)
const placeholderDomains = new Set([
  "example.com", "example.net", "example.org", "example.test",
])

function recordPath(locale: string, kind: string, slug: string): string {
  return path.join(pagesDirectory, locale, kind, slug + ".json")
}

function isReservedSource(url: string): boolean {
  const hostname = new URL(url).hostname.toLowerCase()
  return placeholderDomains.has(hostname) || hostname.endsWith(".example")
}

export function validateGamePageIdentity(
  page: GamePageData,
  entry: ManifestEntry,
  locale: string,
  publishable: boolean,
): void {
  if (page.kind !== entry.pageType || page.slug !== entry.slug || page.locale !== locale) {
    throw new Error("Game page identity mismatch: " + locale + "/" + entry.slug)
  }

  if (publishable) {
    if (page.reviewStatus !== "reviewed") {
      throw new Error("Publishable game data must be reviewed: " + entry.url)
    }
    if (page.sources.some((source) => isReservedSource(source.url))) {
      throw new Error("Replace example source URLs before publishing: " + entry.url)
    }
  }
}

function readGamePage(file: string): GamePageData {
  const raw: unknown = JSON.parse(fs.readFileSync(file, "utf8"))
  const parsed = GamePageSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error("Invalid game page data in " + file + ": " + parsed.error.message)
  }
  return parsed.data
}

/**
 * Game data is optional; existing MDX pages keep their original behavior.
 * Every present data record must match its manifest pageType, slug and locale.
 */
export function getGamePageData(entry: ManifestEntry, locale: string): GamePageData | undefined {
  if (!kinds.has(entry.pageType)) return undefined

  const filename = recordPath(locale, entry.pageType, entry.slug)
  if (!fs.existsSync(filename)) return undefined

  const parsed = readGamePage(filename)
  validateGamePageIdentity(parsed, entry, locale, SiteConfig.publishing.enabled && SiteConfig.i18n.indexedLocales.some(indexed => indexed === locale) && entry.status === "published")
  return parsed
}

/** Review all data records, including drafts, without publishing any new routes. */
/** Optional verified game overview for the homepage. No runtime database. */
export function getReviewedGameInfo() {
  const file = path.join(process.cwd(), "data", "game.json")
  if (!fs.existsSync(file)) return undefined
  const parsed = GameInfoSchema.parse(JSON.parse(fs.readFileSync(file, "utf8")))
  return parsed.verified && parsed.reviewStatus === "reviewed" &&
    Boolean(parsed.lastVerified) &&
    Boolean(parsed.sources?.length) &&
    parsed.sources!.every(item => {
      const host = new URL(item.url).hostname.toLowerCase()
      return !["example.com","example.org","example.net","example.test"].includes(host)
    }) ? parsed : undefined
}

export function validateGamePageInventory(
  locale: string,
  entries: ManifestEntry[],
): void {
  const gameFile = path.join(process.cwd(), "data", "game.json")
  if (fs.existsSync(gameFile)) {
    const parsed = GameInfoSchema.safeParse(JSON.parse(fs.readFileSync(gameFile, "utf8")))
    if (!parsed.success) {
      throw new Error("Invalid game information: " + parsed.error.message)
    }
  }
  const base = path.join(pagesDirectory, locale)
  if (!fs.existsSync(base)) return

  for (const directory of fs.readdirSync(base, { withFileTypes: true })) {
    if (!directory.isDirectory() || !kinds.has(directory.name)) {
      throw new Error("Unknown game data type directory: " + directory.name)
    }
    const kindPath = path.join(base, directory.name)
    for (const file of fs.readdirSync(kindPath)) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*\.json$/u.test(file)) {
        throw new Error("Unexpected game data filename: " + file)
      }
      const slug = file.slice(0, -5)
      const entry = entries.find((item) => item.slug === slug && item.pageType === directory.name)
      if (!entry) {
        throw new Error("Game data has no matching article manifest entry: " + file)
      }
      const data = readGamePage(path.join(kindPath, file))
      validateGamePageIdentity(data, entry, locale, SiteConfig.publishing.enabled && SiteConfig.i18n.indexedLocales.some(indexed => indexed === locale) && entry.status === "published")
    }
  }
}
