import * as z from "zod"
import { supportedLocaleCodes } from "@/config/SiteConfig"

export const gamePageKinds = ["boss", "weapon", "character", "codes", "tier-list"] as const

const text = z.string().trim().min(1)
const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u)
const date = z.iso.date()
const source = z.object({
  title: text,
  url: z.url().refine((value) => /^https?:\/\//u.test(value)),
  datePublished: date.optional(),
}).strict()

const shared = {
  slug,
  locale: z.enum(supportedLocaleCodes),
  gameVersion: text,
  lastVerified: date,
  reviewStatus: z.enum(["draft", "reviewed"]),
  sources: z.array(source).min(1),
}

const ability = z.object({ name: text, description: text }).strict()

const boss = z.object({
  ...shared,
  kind: z.literal("boss"),
  boss: z.object({
    name: text,
    location: text,
    weaknesses: z.array(text),
    phases: z.array(ability).min(1),
    rewards: z.array(text),
  }).strict(),
}).strict()

const weapon = z.object({
  ...shared,
  kind: z.literal("weapon"),
  weapon: z.object({
    name: text,
    category: text,
    rarity: text.optional(),
    stats: z.array(z.object({ label: text, value: text }).strict()),
    acquisition: z.array(text).min(1),
    upgrades: z.array(text).optional(),
  }).strict(),
}).strict()

const character = z.object({
  ...shared,
  kind: z.literal("character"),
  character: z.object({
    name: text,
    role: text,
    abilities: z.array(ability),
    unlockMethods: z.array(text).min(1),
  }).strict(),
}).strict()

const codes = z.object({
  ...shared,
  kind: z.literal("codes"),
  codes: z.array(z.object({
    code: text,
    reward: text,
    status: z.enum(["active", "expired", "unverified"]),
    lastChecked: date,
  }).strict()).min(1),
}).strict()

const tierList = z.object({
  ...shared,
  kind: z.literal("tier-list"),
  criteria: text,
  entries: z.array(z.object({
    name: text,
    tier: z.enum(["S", "A", "B", "C", "D"]),
    reason: text,
  }).strict()).min(1),
}).strict()

/** Optional per-page verified game facts, added alongside a reviewed MDX article. */
export const GamePageSchema = z.discriminatedUnion("kind", [
  boss, weapon, character, codes, tierList,
])
export type GamePageData = z.infer<typeof GamePageSchema>

export const GameInfoSchema = z.object({
  name: text,
  genre: z.enum(["action-rpg", "simulation", "live-service", "mini-game"]),
  status: z.enum(["unknown", "upcoming", "early-access", "released"]),
  platforms: z.array(text),
  officialUrl: z.url().refine((value) => /^https?:\/\//u.test(value)).optional(),
  verified: z.boolean(),
  reviewStatus: z.enum(["draft", "reviewed"]),
  lastVerified: date.optional(),
  sources: z.array(source).optional(),
}).strict()
