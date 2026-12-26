import { describe, expect, it } from "vitest"
import { GamePageSchema, GameInfoSchema } from "@/libs/GamePageSchema"
import { validateGamePageIdentity } from "@/libs/GamePageContent"
import type { ManifestEntry } from "@/libs/SiteContentSchema"

const example: ManifestEntry = {
  slug: "sample-boss",
  translationKey: "sample-boss",
  title: "Sample Boss",
  section: "bosses",
  url: "/bosses/sample-boss/",
  primaryKeyword: "sample boss",
  secondaryKeywords: [],
  playerQuestion: "How do I defeat this boss?",
  intent: "informational",
  pageType: "boss",
  contentRole: "reference",
  parentSlug: null,
  priority: "medium",
  status: "draft",
  evidenceSourceIds: [],
  relatedSlugs: [],
  pinned: false,
}
const sampleBoss = {
  kind: "boss",
  locale: "en",
  slug: "sample-boss",
  gameVersion: "1.0",
  lastVerified: "2026-10-28",
  reviewStatus: "draft",
  sources: [{ title: "Fixture", url: "https://example.org/source" }],
  boss: {
    name: "Sample Boss",
    location: "Sample Arena",
    weaknesses: ["Example weakness"],
    phases: [{ name: "Phase 1", description: "Test mechanic" }],
    rewards: [],
  },
}

describe("GamePageSchema", () => {
  it("parses a boss draft without publishing it", () => {
    expect(GamePageSchema.safeParse(sampleBoss).success).toBe(true)
  })

  it("rejects an unexpected game page kind", () => {
    expect(GamePageSchema.safeParse({ ...sampleBoss, kind: "map" }).success).toBe(false)
  })

  it("rejects a non-HTTP source", () => {
    expect(GamePageSchema.safeParse({
      ...sampleBoss,
      sources: [{ title: "Unsafe", url: "javascript:alert(1)" }],
    }).success).toBe(false)
  })

  it("rejects a game page with missing required fields", () => {
    expect(GamePageSchema.safeParse({ ...sampleBoss, boss: { name: "Test" } }).success).toBe(false)
  })

  it("accepts codes, weapons, characters and tier lists", () => {
    const shared = {
      slug: "sample-boss",
      locale: "en",
      gameVersion: "1.0",
      lastVerified: "2026-10-28",
      reviewStatus: "draft",
      sources: sampleBoss.sources,
    }
    const samples = [
      { ...shared, kind: "codes", codes: [{ code: "TEST", reward: "Test", status: "unverified", lastChecked: "2026-10-28" }] },
      { ...shared, kind: "weapon", weapon: { name: "Example", category: "Sword", stats: [], acquisition: ["Test"] } },
      { ...shared, kind: "character", character: { name: "Example", role: "Support", abilities: [], unlockMethods: ["Test"] } },
      { ...shared, kind: "tier-list", criteria: "Test criteria", entries: [{ name: "Example", tier: "B", reason: "Test only" }] },
    ]
    for (const item of samples) {
      expect(GamePageSchema.safeParse(item).success).toBe(true)
    }
  })
})

describe("GamePageContent review gate", () => {
  it("accepts a matching unpublished draft", () => {
    const page = GamePageSchema.parse(sampleBoss)
    expect(() => validateGamePageIdentity(page, example, "en", false)).not.toThrow()
  })

  it("rejects an identity mismatch", () => {
    const page = GamePageSchema.parse(sampleBoss)
    expect(() => validateGamePageIdentity(page, { ...example, slug: "different" }, "en", false)).toThrow()
  })

  it("rejects unreviewed records before publishing", () => {
    const page = GamePageSchema.parse(sampleBoss)
    expect(() => validateGamePageIdentity(page, example, "en", true)).toThrow()
  })

  it("rejects sample sources even if marked reviewed", () => {
    const page = GamePageSchema.parse({ ...sampleBoss, reviewStatus: "reviewed" })
    expect(() => validateGamePageIdentity(page, example, "en", true)).toThrow()
  })
})

describe("GameInfoSchema", () => {
  it("accepts the initializer's game metadata format", () => {
    expect(GameInfoSchema.safeParse({
      name: "Sample Game", genre: "action-rpg", status: "upcoming",
      platforms: ["PC"], verified: false, reviewStatus: "draft",
    }).success).toBe(true)
  })
})
