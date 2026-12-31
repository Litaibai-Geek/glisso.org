import {
  JUDGMENT_META,
  MAX_AUDIO_OFFSET_MS,
  MIN_AUDIO_OFFSET_MS,
  computeAccuracy,
  computeAvgDeltaMs,
  gradeFromAccuracy,
  sanitizePlayerName,
  type BackingStyle,
  type DailyArchiveEntry,
  type GlissoProfile,
  type GrooveStyle,
  type SkillAggregate,
  type SkillCategory,
  type SongBest,
  type SoundKit,
  type StageSummary,
} from "./rhythmTypes"

const PROFILE_KEY = "glisso_profile_v2"
const LEGACY_KEY = "glisso_daily_stats_v1"

const ALL_SKILLS: SkillCategory[] = [
  "quarters",
  "eighths",
  "sixteenths",
  "dotted",
  "triplets",
  "syncopation",
  "rests",
]

function emptySkills(): Record<SkillCategory, SkillAggregate> {
  return {
    quarters: { hitsWeight: 0, total: 0 },
    eighths: { hitsWeight: 0, total: 0 },
    sixteenths: { hitsWeight: 0, total: 0 },
    dotted: { hitsWeight: 0, total: 0 },
    triplets: { hitsWeight: 0, total: 0 },
    syncopation: { hitsWeight: 0, total: 0 },
    rests: { hitsWeight: 0, total: 0 },
  }
}

export function createDefaultProfile(): GlissoProfile {
  return {
    version: 2,
    audioOffsetMs: 0,
    soundKit: "woodblock",
    backingStyle: "groove",
    grooveStyle: "neosoul",
    playerName: "",
    playerToken: "",
    melodic: true,
    blindCursor: false,
    holdMode: false,
    strictTiming: false,
    subdivide: false,
    streak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    dailyArchive: {},
    endlessBestRound: 0,
    endlessBestScore: 0,
    tempoTestBestScore: 0,
    tempoTestBestMae: null,
    songBests: {},
    totalNotes: 0,
    totalDeltaSum: 0,
    totalTimedNotes: 0,
    skills: emptySkills(),
  }
}

function isValidBackingStyle(value: unknown): value is BackingStyle {
  return value === "click" || value === "groove"
}

function isValidGrooveStyle(value: unknown): value is GrooveStyle {
  return value === "neosoul" || value === "synthwave" || value === "lofi" || value === "chiptune"
}

function isValidSoundKit(value: unknown): value is SoundKit {
  return value === "woodblock" || value === "piano" || value === "rimshot" || value === "marimba"
}

function getPreviousUtcDate(dateKey: string): string {
  const parsed = new Date(`${dateKey}T00:00:00.000Z`)
  parsed.setUTCDate(parsed.getUTCDate() - 1)
  return parsed.toISOString().slice(0, 10)
}

function pruneArchive(archive: Record<string, DailyArchiveEntry>): Record<string, DailyArchiveEntry> {
  const keys = Object.keys(archive).sort().reverse().slice(0, 14)
  const pruned: Record<string, DailyArchiveEntry> = {}
  for (const key of keys) {
    const entry = archive[key]
    if (entry) pruned[key] = entry
  }
  return pruned
}

const PLAYER_TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/u

function generatePlayerToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(16)
    crypto.getRandomValues(bytes)
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
  }
  return `glisso_${Date.now().toString(36)}_fallback`
}

/**
 * Checks whether a Glisso profile or legacy stats record already exists in localStorage.
 * Must be called before `loadProfile()` because `loadProfile()` writes a fresh profile when missing.
 * @returns True when a stored profile or legacy stats record is present.
 */
export function hasStoredProfile(): boolean {
  if (typeof window === "undefined") return false
  try {
    return (
      window.localStorage.getItem(PROFILE_KEY) !== null ||
      window.localStorage.getItem(LEGACY_KEY) !== null
    )
  } catch {
    return false
  }
}

/** Loads the player's local Glisso profile, gracefully migrating v1 daily stats if present. */
export function loadProfile(): GlissoProfile {
  const fallback = createDefaultProfile()
  if (typeof window === "undefined") return fallback

  try {
    const raw = window.localStorage.getItem(PROFILE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GlissoProfile>
      const skills = emptySkills()
      if (parsed.skills && typeof parsed.skills === "object") {
        for (const cat of ALL_SKILLS) {
          const item = parsed.skills[cat]
          if (item && typeof item.hitsWeight === "number" && typeof item.total === "number") {
            skills[cat] = { hitsWeight: item.hitsWeight, total: item.total }
          }
        }
      }
      const existingToken =
        typeof parsed.playerToken === "string" && PLAYER_TOKEN_RE.test(parsed.playerToken)
          ? parsed.playerToken
          : null
      const playerToken = existingToken ?? generatePlayerToken()
      const loaded: GlissoProfile = {
        version: 2,
        audioOffsetMs:
          typeof parsed.audioOffsetMs === "number"
            ? Math.max(MIN_AUDIO_OFFSET_MS, Math.min(MAX_AUDIO_OFFSET_MS, Math.round(parsed.audioOffsetMs)))
            : 0,
        soundKit: isValidSoundKit(parsed.soundKit) ? parsed.soundKit : "woodblock",
        backingStyle: isValidBackingStyle(parsed.backingStyle) ? parsed.backingStyle : "groove",
        grooveStyle: isValidGrooveStyle(parsed.grooveStyle) ? parsed.grooveStyle : "neosoul",
        playerName: typeof parsed.playerName === "string" ? sanitizePlayerName(parsed.playerName).slice(0, 16) : "",
        playerToken,
        melodic: typeof parsed.melodic === "boolean" ? parsed.melodic : true,
        blindCursor: typeof parsed.blindCursor === "boolean" ? parsed.blindCursor : false,
        holdMode: typeof parsed.holdMode === "boolean" ? parsed.holdMode : false,
        strictTiming: typeof parsed.strictTiming === "boolean" ? parsed.strictTiming : false,
        subdivide: typeof parsed.subdivide === "boolean" ? parsed.subdivide : false,
        streak: typeof parsed.streak === "number" ? parsed.streak : 0,
        bestStreak: typeof parsed.bestStreak === "number" ? parsed.bestStreak : 0,
        lastCompletedDate:
          typeof parsed.lastCompletedDate === "string" ? parsed.lastCompletedDate : null,
        dailyArchive:
          parsed.dailyArchive && typeof parsed.dailyArchive === "object"
            ? pruneArchive(parsed.dailyArchive)
            : {},
        endlessBestRound: typeof parsed.endlessBestRound === "number" ? parsed.endlessBestRound : 0,
        endlessBestScore: typeof parsed.endlessBestScore === "number" ? parsed.endlessBestScore : 0,
        tempoTestBestScore: typeof parsed.tempoTestBestScore === "number" ? parsed.tempoTestBestScore : 0,
        tempoTestBestMae: typeof parsed.tempoTestBestMae === "number" ? parsed.tempoTestBestMae : null,
        songBests:
          parsed.songBests && typeof parsed.songBests === "object" ? parsed.songBests : {},
        totalNotes: typeof parsed.totalNotes === "number" ? parsed.totalNotes : 0,
        totalDeltaSum: typeof parsed.totalDeltaSum === "number" ? parsed.totalDeltaSum : 0,
        totalTimedNotes: typeof parsed.totalTimedNotes === "number" ? parsed.totalTimedNotes : 0,
        skills,
      }
      if (!existingToken) {
        saveProfile(loaded)
      }
      return loaded
    }

    const legacyRaw = window.localStorage.getItem(LEGACY_KEY)
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as {
        lastCompletedDate?: string | null
        streak?: number
        bestStreak?: number
      }
      const migrated: GlissoProfile = {
        ...fallback,
        playerToken: generatePlayerToken(),
        lastCompletedDate:
          typeof legacy.lastCompletedDate === "string" ? legacy.lastCompletedDate : null,
        streak: typeof legacy.streak === "number" ? legacy.streak : 0,
        bestStreak: typeof legacy.bestStreak === "number" ? legacy.bestStreak : 0,
      }
      saveProfile(migrated)
      return migrated
    }
  } catch {
    // Ignore storage read errors in restricted browsing modes.
  }

  const fresh: GlissoProfile = { ...fallback, playerToken: generatePlayerToken() }
  saveProfile(fresh)
  return fresh
}

/** Persists the player's Glisso profile to localStorage safely. */
export function saveProfile(profile: GlissoProfile): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile))
  } catch {
    // Ignore storage quota or restricted context errors.
  }
}

/** Updates lifetime note counts, timing bias, and per-skill accuracy after any completed stage. */
export function recordStageStats(profile: GlissoProfile, summary: StageSummary): GlissoProfile {
  const skills: Record<SkillCategory, SkillAggregate> = {
    quarters: { ...profile.skills.quarters },
    eighths: { ...profile.skills.eighths },
    sixteenths: { ...profile.skills.sixteenths },
    dotted: { ...profile.skills.dotted },
    triplets: { ...profile.skills.triplets },
    syncopation: { ...profile.skills.syncopation },
    rests: { ...profile.skills.rests },
  }

  let totalNotes = profile.totalNotes
  let totalDeltaSum = profile.totalDeltaSum
  let totalTimedNotes = profile.totalTimedNotes

  for (const res of summary.results) {
    totalNotes += 1
    if (res.deltaMs !== null) {
      totalDeltaSum += res.deltaMs
      totalTimedNotes += 1
    }
    const bucket = skills[res.skillTag]
    bucket.hitsWeight += JUDGMENT_META[res.judgment].weight
    bucket.total += 1
  }

  if (summary.strayTaps > 0) {
    skills.rests.total += summary.strayTaps
  }

  const next: GlissoProfile = {
    ...profile,
    totalNotes,
    totalDeltaSum,
    totalTimedNotes,
    skills,
  }
  saveProfile(next)
  return next
}

/** Records a completed Daily 5 run for a given UTC date key and updates streak if current day. */
export function recordDailyRun(options: {
  profile: GlissoProfile
  dateKey: string
  todayUtcKey: string
  summaries: StageSummary[]
}): GlissoProfile {
  const { profile, dateKey, todayUtcKey, summaries } = options
  const allResults = summaries.flatMap((s) => s.results)
  const totalStray = summaries.reduce((sum, s) => sum + s.strayTaps, 0)
  const accuracy = computeAccuracy(allResults, totalStray)
  const avgDeltaMs = computeAvgDeltaMs(allResults)
  const grade = gradeFromAccuracy(accuracy)
  const blindCursor = summaries.every((s) => s.blindCursor)

  let streak = profile.streak
  let lastCompletedDate = profile.lastCompletedDate
  if (dateKey === todayUtcKey && profile.lastCompletedDate !== todayUtcKey) {
    streak = profile.lastCompletedDate === getPreviousUtcDate(todayUtcKey) ? profile.streak + 1 : 1
    lastCompletedDate = todayUtcKey
  }

  const prevBest = profile.dailyArchive[dateKey]
  const entry: DailyArchiveEntry =
    prevBest && prevBest.accuracy > accuracy
      ? prevBest
      : { dateKey, accuracy, grade, avgDeltaMs, blindCursor, summaries }

  const next: GlissoProfile = {
    ...profile,
    streak,
    bestStreak: Math.max(profile.bestStreak, streak),
    lastCompletedDate,
    dailyArchive: pruneArchive({
      ...profile.dailyArchive,
      [dateKey]: entry,
    }),
  }
  saveProfile(next)
  return next
}

/** Updates Endless Tempo Ramp personal best round and score. */
export function recordEndlessRun(options: {
  profile: GlissoProfile
  round: number
  score: number
}): GlissoProfile {
  const next: GlissoProfile = {
    ...options.profile,
    endlessBestRound: Math.max(options.profile.endlessBestRound, options.round),
    endlessBestScore: Math.max(options.profile.endlessBestScore, options.score),
  }
  saveProfile(next)
  return next
}

/** Updates personal best for the "Rushing or Dragging?" blind tempo drift test. */
export function recordTempoTestRun(options: {
  profile: GlissoProfile
  score: number
  maeMs: number
}): GlissoProfile {
  const prevMae = options.profile.tempoTestBestMae
  const next: GlissoProfile = {
    ...options.profile,
    tempoTestBestScore: Math.max(options.profile.tempoTestBestScore, options.score),
    tempoTestBestMae: prevMae === null ? options.maeMs : Math.min(prevMae, options.maeMs),
  }
  saveProfile(next)
  return next
}

/** Records a player's personal best performance on a curated classic song. */
export function recordSongRun(options: {
  profile: GlissoProfile
  songId: string
  accuracy: number
  grade: "S" | "A" | "B" | "C" | "D"
  score: number
}): GlissoProfile {
  const prev = options.profile.songBests[options.songId]
  const best: SongBest =
    prev && (prev.accuracy > options.accuracy || (prev.accuracy === options.accuracy && prev.score >= options.score))
      ? prev
      : { accuracy: options.accuracy, grade: options.grade, score: options.score }
  const next: GlissoProfile = {
    ...options.profile,
    songBests: {
      ...options.profile.songBests,
      [options.songId]: best,
    },
  }
  saveProfile(next)
  return next
}

/** Returns the skill category with the lowest accuracy among skills with at least 3 judged notes. */
export function getWeakestSkill(profile: GlissoProfile): SkillCategory | null {
  let worst: SkillCategory | null = null
  let worstRatio = Number.POSITIVE_INFINITY
  for (const cat of ALL_SKILLS) {
    const agg = profile.skills[cat]
    if (agg.total < 3) continue
    const ratio = agg.hitsWeight / agg.total
    if (ratio < worstRatio) {
      worstRatio = ratio
      worst = cat
    }
  }
  return worst
}
