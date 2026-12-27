export type Difficulty = "easy" | "medium" | "hard"

export type Meter = "4/4" | "3/4" | "6/8"

export type SkillCategory =
  | "quarters"
  | "eighths"
  | "sixteenths"
  | "dotted"
  | "triplets"
  | "syncopation"
  | "rests"

export type SkillFocus = "all" | "dotted" | "sixteenths" | "triplets" | "syncopation" | "rests"

export type SoundKit = "woodblock" | "piano" | "rimshot" | "marimba"

export type BackingStyle = "click" | "groove"

export type GrooveStyle = "neosoul" | "synthwave" | "lofi" | "chiptune"

export type GameMode = "daily" | "songs" | "endless" | "echo" | "practice"

export type SongTheme = "birthday" | "christmas" | "newyear" | "classical" | "boss"

export type SongChord = {
  bass: number
  notes: number[]
}

export type SongBest = {
  accuracy: number
  grade: "S" | "A" | "B" | "C" | "D"
  score: number
}

export type MusicalCardPayload = {
  s: string
  to: string
  fr: string
  w: string
  k: SoundKit
  a: number
  p: number
  o: Array<number | null>
}

export type StageTab = "play" | "tempo" | "archive" | "stats" | "leaderboard"

/** Duration in ticks where 1 quarter note = 12 ticks (enables exact 16ths=3 and 8th triplets=4). */
export type NoteTicks = 3 | 4 | 6 | 9 | 12 | 18 | 24

export type JudgmentKind = "perfect" | "good" | "early" | "late" | "miss"

export type MeterSpec = {
  meter: Meter
  numerator: number
  denominator: number
  pulsesPerBar: number
  ticksPerBar: number
  ticksPerPulse: number
  countInPulses: number
  /** Ticks corresponding to 1 BPM unit (12 = quarter in 4/4 & 3/4, 18 = dotted quarter in 6/8). */
  ticksPerBpmUnit: number
  /** Zero-based pulse indices within a bar that receive a medium accent. */
  mediumAccentPulses: number[]
  /** Pulse indices that are grouped into strong beat units for beaming. */
  ticksPerBeamGroup: number
}

export type RhythmEvent = {
  id: string
  bar: number
  /** 0-based tick offset within the pattern (12 ticks = 1 quarter note). */
  startTick: number
  ticks: NoteTicks
  isRest: boolean
  isDotted: boolean
  isTriplet: boolean
  /** True if this notehead ties into the immediately following notehead. */
  tiedToNext: boolean
  /** True if this notehead is a held continuation of the previous note (NOT a tap target). */
  tiedFromPrev: boolean
  /** Total sustain ticks (summed across tied chain for playable notes). */
  sustainTicks: number
  /** Staff steps relative to middle line B4 (-6=C4 .. +6=A5). */
  pitchStep: number
  /** Optional sharp or flat glyph displayed before the notehead. */
  accidental?: "#" | "b"
  /** MIDI pitch used when melodic mode is enabled. */
  midiNote: number
  /** Primary skill category used for per-skill analytics. */
  skillTag: SkillCategory
  /** Exact pulse offset from bar 1 beat 1 (used for visual beat alignment). */
  startBeat: number
}

export type RhythmPattern = {
  id: string
  title: string
  subtitle: string
  meter: Meter
  difficulty: Difficulty
  bpm: number
  bars: number
  ticksPerBar: number
  totalTicks: number
  totalBeats: number
  events: RhythmEvent[]
  playableCount: number
  hasTriplets: boolean
  hasTies: boolean
  /** Optional per-bar harmony progression for curated songs. */
  customChords?: SongChord[]
}

export type SongDefinition = {
  id: string
  title: string
  composer: string
  occasion: string
  emoji: string
  theme: SongTheme
  meter: Meter
  bpm: number
  difficulty: Difficulty
  defaultWish: string
  phrases: RhythmPattern[]
}

export type NoteResult = {
  eventId: string
  judgment: JudgmentKind
  /** Signed timing error in ms (negative = early, positive = late, null = missed). */
  deltaMs: number | null
  skillTag: SkillCategory
  /** True when Hold mode detected an early release on a sustained note. */
  releasedShort?: boolean
}

export type TapMark = {
  id: number
  tick: number
  judgment: JudgmentKind
  isStray: boolean
  deltaMs: number | null
}

export type GhostRivalMark = {
  id: number
  tick: number
  deltaMs: number | null
}

export type MusicianRank = {
  title: string
  tagline: string
  accentHex: string
}

export type TempoTestSample = {
  beatIndex: number
  deltaMs: number | null
}

export type TempoTestResult = {
  bpm: number
  samples: TempoTestSample[]
  meanDriftMs: number
  maeMs: number
  score: number
  verdictTitle: string
  verdictTagline: string
  verdictAccent: string
}

export type StageSummary = {
  patternId: string
  title: string
  meter: Meter
  difficulty: Difficulty
  bpm: number
  blindCursor: boolean
  holdMode: boolean
  results: NoteResult[]
  tapMarks: TapMark[]
  strayTaps: number
  accuracy: number
  score?: number
  maxCombo: number
  avgDeltaMs: number | null
  counts: Record<JudgmentKind, number>
}

export type DailyArchiveEntry = {
  dateKey: string
  accuracy: number
  grade: "S" | "A" | "B" | "C" | "D"
  avgDeltaMs: number | null
  blindCursor: boolean
  summaries: StageSummary[]
}

export type SkillAggregate = {
  hitsWeight: number
  total: number
}

export type GlissoProfile = {
  version: 2
  audioOffsetMs: number
  soundKit: SoundKit
  backingStyle: BackingStyle
  grooveStyle: GrooveStyle
  playerName: string
  playerToken: string
  melodic: boolean
  blindCursor: boolean
  holdMode: boolean
  strictTiming: boolean
  subdivide: boolean
  streak: number
  bestStreak: number
  lastCompletedDate: string | null
  dailyArchive: Record<string, DailyArchiveEntry>
  endlessBestRound: number
  endlessBestScore: number
  tempoTestBestScore: number
  tempoTestBestMae: number | null
  songBests: Record<string, SongBest>
  totalNotes: number
  totalDeltaSum: number
  totalTimedNotes: number
  skills: Record<SkillCategory, SkillAggregate>
}

export type ChallengePayload = {
  m: Meter
  d: Difficulty
  f: SkillFocus
  b: number
  n: number
  l: 0 | 1
  t?: number
}

export type DuelPayload = {
  m: Meter
  d: Difficulty
  f: SkillFocus
  b: number
  n: number
  l: 0 | 1
  /** Sanitized rival nickname (max 12 chars). */
  u: string
  /** Rival accuracy percentage (0..100). */
  a: number
  /** Rival mean absolute timing error in ms. */
  p: number
  /** Per-note signed offsets in ms, or null for missed note. */
  o: Array<number | null>
}

export type EndlessState = {
  round: number
  hearts: number
  score: number
  bpm: number
  active: boolean
  gameOver: boolean
}

export const TICKS_PER_QUARTER = 12
export const MIN_BPM = 60
export const MAX_BPM = 150
export const DEFAULT_PRACTICE_BPM = 92
export const MIN_AUDIO_OFFSET_MS = -180
export const MAX_AUDIO_OFFSET_MS = 180
export const ENDLESS_PASS_ACCURACY = 70
export const ENDLESS_MAX_HEARTS = 3
export const BULLSEYE_MS = 12
const GLISSO_EPOCH_UTC = "2026-12-26"

export const GROOVE_STYLE_LABELS: Record<GrooveStyle, string> = {
  neosoul: "Neo-Soul",
  synthwave: "Synthwave",
  lofi: "Lo-Fi Hop",
  chiptune: "Chiptune",
}

export const GROOVE_STYLES: GrooveStyle[] = ["neosoul", "synthwave", "lofi", "chiptune"]

/** Returns the active arcade score multiplier (1x–4x) based on live consecutive combo. */
export function getMultiplierForCombo(combo: number): 1 | 2 | 3 | 4 {
  if (combo >= 12) return 4
  if (combo >= 8) return 3
  if (combo >= 4) return 2
  return 1
}

/** Picks a deterministic musical groove style for a given UTC Daily Jam date. */
export function getDailyGrooveStyle(utcDateKey: string): GrooveStyle {
  let sum = 0
  for (let i = 0; i < utcDateKey.length; i += 1) {
    sum = (sum + utcDateKey.charCodeAt(i) * (i + 1)) >>> 0
  }
  return GROOVE_STYLES[sum % GROOVE_STYLES.length] ?? "neosoul"
}

export const SKILL_LABELS: Record<SkillCategory, string> = {
  quarters: "Quarters",
  eighths: "Eighths",
  sixteenths: "Sixteenths",
  dotted: "Dotted",
  triplets: "Triplets",
  syncopation: "Syncopation",
  rests: "Rests & Timing",
}

export const SKILL_TO_FOCUS: Record<SkillCategory, SkillFocus> = {
  quarters: "all",
  eighths: "all",
  sixteenths: "sixteenths",
  dotted: "dotted",
  triplets: "triplets",
  syncopation: "syncopation",
  rests: "rests",
}

export const SOUND_KIT_LABELS: Record<SoundKit, string> = {
  woodblock: "Woodblock",
  piano: "Piano",
  rimshot: "Rimshot",
  marimba: "Marimba",
}

export const STANDARD_TIMING_WINDOWS = {
  bullseyeMs: 18,
  perfectMs: 70,
  goodMs: 135,
  missMs: 210,
} as const

export const STRICT_TIMING_WINDOWS = {
  bullseyeMs: 12,
  perfectMs: 42,
  goodMs: 88,
  missMs: 165,
} as const

export const TIMING_WINDOWS = STANDARD_TIMING_WINDOWS

/** Returns the active timing windows for Standard (arcade) or Pro Strict precision. */
export function getTimingWindows(strict: boolean) {
  return strict ? STRICT_TIMING_WINDOWS : STANDARD_TIMING_WINDOWS
}

export const JUDGMENT_META: Record<
  JudgmentKind,
  { label: string; emoji: string; weight: number; stroke: string; badgeClass: string }
> = {
  perfect: {
    label: "PERFECT",
    emoji: "🟩",
    weight: 1,
    stroke: "#059669",
    badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  },
  good: {
    label: "GOOD",
    emoji: "🟨",
    weight: 0.75,
    stroke: "#d97706",
    badgeClass: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  },
  early: {
    label: "EARLY",
    emoji: "🟦",
    weight: 0.4,
    stroke: "#0284c7",
    badgeClass: "bg-sky-500/20 text-sky-300 border-sky-500/40",
  },
  late: {
    label: "LATE",
    emoji: "🟧",
    weight: 0.4,
    stroke: "#ea580c",
    badgeClass: "bg-orange-500/20 text-orange-300 border-orange-500/40",
  },
  miss: {
    label: "MISS",
    emoji: "🟥",
    weight: 0,
    stroke: "#e11d48",
    badgeClass: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  },
}

const METER_SPECS: Record<Meter, MeterSpec> = {
  "4/4": {
    meter: "4/4",
    numerator: 4,
    denominator: 4,
    pulsesPerBar: 4,
    ticksPerBar: 48,
    ticksPerPulse: 12,
    countInPulses: 4,
    ticksPerBpmUnit: 12,
    mediumAccentPulses: [2],
    ticksPerBeamGroup: 12,
  },
  "3/4": {
    meter: "3/4",
    numerator: 3,
    denominator: 4,
    pulsesPerBar: 3,
    ticksPerBar: 36,
    ticksPerPulse: 12,
    countInPulses: 3,
    ticksPerBpmUnit: 12,
    mediumAccentPulses: [],
    ticksPerBeamGroup: 12,
  },
  "6/8": {
    meter: "6/8",
    numerator: 6,
    denominator: 8,
    pulsesPerBar: 6,
    ticksPerBar: 36,
    ticksPerPulse: 6,
    countInPulses: 6,
    ticksPerBpmUnit: 18,
    mediumAccentPulses: [3],
    ticksPerBeamGroup: 18,
  },
}

/** Returns exact integer tick and pulse geometry for a supported time signature. */
export function getMeterSpec(meter: Meter): MeterSpec {
  return METER_SPECS[meter]
}

/** Converts BPM in a given meter into exact seconds per integer tick. */
export function getSecondsPerTick(bpm: number, meter: Meter): number {
  const spec = getMeterSpec(meter)
  return 60 / bpm / spec.ticksPerBpmUnit
}

/** Classifies a signed millisecond offset into a rhythm judgment tier. */
export function classifyTiming(deltaMs: number, strict = false): JudgmentKind {
  const win = getTimingWindows(strict)
  const abs = Math.abs(deltaMs)
  if (abs <= win.perfectMs) return "perfect"
  if (abs <= win.goodMs) return "good"
  if (abs <= win.missMs) return deltaMs < 0 ? "early" : "late"
  return "miss"
}

/** Computes weighted accuracy percentage (0–100) with a gentle penalty for stray rest taps. */
export function computeAccuracy(results: NoteResult[], strayTaps: number): number {
  const denom = results.length + strayTaps * 0.5
  if (denom === 0) return 0
  const score = results.reduce((sum, item) => sum + JUDGMENT_META[item.judgment].weight, 0)
  return Math.round((score / denom) * 100)
}

/** Computes mean signed millisecond offset across timed (non-miss) hits. */
export function computeAvgDeltaMs(results: NoteResult[]): number | null {
  const timed = results.filter((item) => item.deltaMs !== null)
  if (timed.length === 0) return null
  const total = timed.reduce((sum, item) => sum + (item.deltaMs ?? 0), 0)
  return Math.round(total / timed.length)
}

/** Computes mean absolute timing error (±ms) across timed hits. */
export function computeMaeMs(results: NoteResult[]): number | null {
  const timed = results.filter((item) => item.deltaMs !== null)
  if (timed.length === 0) return null
  const total = timed.reduce((sum, item) => sum + Math.abs(item.deltaMs ?? 0), 0)
  return Math.round(total / timed.length)
}

/** Computes the global sequential Daily issue number starting at #1 on 2026-12-26 UTC. */
export function getDailyIssueNumber(utcDateKey: string): number {
  const epochMs = Date.parse(`${GLISSO_EPOCH_UTC}T00:00:00.000Z`)
  const targetMs = Date.parse(`${utcDateKey}T00:00:00.000Z`)
  if (!Number.isFinite(targetMs)) return 1
  const diffDays = Math.floor((targetMs - epochMs) / 86_400_000)
  return Math.max(1, diffDays + 1)
}

/** Assigns a shareable musician persona badge from accuracy, precision, and timing bias. */
export function getMusicianRank(options: {
  accuracy: number
  maeMs: number | null
  avgDeltaMs: number | null
}): MusicianRank {
  const { accuracy, maeMs, avgDeltaMs } = options
  if (accuracy >= 95 && maeMs !== null && maeMs <= 18) {
    return { title: "HUMAN METRONOME", tagline: "Surgical pocket · Top tier", accentHex: "#10b981" }
  }
  if (accuracy >= 88 && maeMs !== null && maeMs <= 32) {
    return { title: "SESSION PRO", tagline: "Studio-ready sight reader", accentHex: "#f59e0b" }
  }
  if (avgDeltaMs !== null && avgDeltaMs <= -25) {
    return { title: "RUSHING!", tagline: "Not quite my tempo — ease back", accentHex: "#38bdf8" }
  }
  if (avgDeltaMs !== null && avgDeltaMs >= 25) {
    return { title: "DRAGGING!", tagline: "Behind the beat — look ahead", accentHex: "#fb923c" }
  }
  if (accuracy >= 70) {
    return { title: "BAND TIGHT", tagline: "Solid groove, sharpening up", accentHex: "#fbbf24" }
  }
  return { title: "JAZZ VISIONARY", tagline: "Playing in glorious free time", accentHex: "#f43f5e" }
}

/** Scores an 8-beat blind tempo drift test and produces a Whiplash-inspired verdict. */
export function computeTempoTestResult(options: {
  bpm: number
  samples: TempoTestSample[]
}): TempoTestResult {
  const valid = options.samples.filter((s) => s.deltaMs !== null)
  if (valid.length === 0) {
    return {
      bpm: options.bpm,
      samples: options.samples,
      meanDriftMs: 0,
      maeMs: 180,
      score: 0,
      verdictTitle: "MISSED THE COUNT",
      verdictTagline: "Tap all 8 blind beats after the clicks stop",
      verdictAccent: "#f43f5e",
    }
  }

  const sumSigned = valid.reduce((acc, s) => acc + (s.deltaMs ?? 0), 0)
  const sumAbs = valid.reduce((acc, s) => acc + Math.abs(s.deltaMs ?? 0), 0)
  const meanDriftMs = Math.round(sumSigned / valid.length)
  const maeMs = Math.round(sumAbs / valid.length)
  const completionPenalty = (options.samples.length - valid.length) * 10
  const score = Math.max(0, Math.min(100, Math.round(100 - maeMs * 1.15 - completionPenalty)))

  let verdictTitle = "BAND TIGHT"
  let verdictTagline = "Respectable inner pulse — push for sub-15ms!"
  let verdictAccent = "#fbbf24"

  if (maeMs <= 14 && valid.length >= 7) {
    verdictTitle = "HUMAN METRONOME"
    verdictTagline = "Wait… do you have a quartz crystal in your wrist?"
    verdictAccent = "#10b981"
  } else if (maeMs <= 26 && valid.length >= 7) {
    verdictTitle = "SESSION PRO"
    verdictTagline = "Locked-in pocket. Every drummer wants to hire you."
    verdictAccent = "#f59e0b"
  } else if (meanDriftMs <= -22) {
    verdictTitle = "RUSHING!"
    verdictTagline = "Fletcher is throwing a chair. Breathe and sit back."
    verdictAccent = "#38bdf8"
  } else if (meanDriftMs >= 22) {
    verdictTitle = "DRAGGING!"
    verdictTagline = "Slightly behind the beat. Subdivide out loud."
    verdictAccent = "#fb923c"
  } else if (maeMs >= 55) {
    verdictTitle = "JAZZ VISIONARY"
    verdictTagline = "Tempo is merely a suggestion."
    verdictAccent = "#f43f5e"
  }

  return {
    bpm: options.bpm,
    samples: options.samples,
    meanDriftMs,
    maeMs,
    score,
    verdictTitle,
    verdictTagline,
    verdictAccent,
  }
}

/** Formats a shareable summary card for the "Rushing or Dragging?" blind tempo test. */
export function formatTempoTestShareText(result: TempoTestResult): string {
  const driftBars = result.samples
    .map((s) => {
      if (s.deltaMs === null) return "🟥"
      const abs = Math.abs(s.deltaMs)
      if (abs <= 15) return "🟩"
      if (abs <= 32) return "🟨"
      return s.deltaMs < 0 ? "🟦" : "🟧"
    })
    .join("")
  return [
    `Glisso Tempo Test · ${result.bpm} BPM`,
    `${result.verdictTitle} · ${result.score}/100`,
    `Precision ±${result.maeMs}ms · Mean Drift ${formatSignedMs(result.meanDriftMs)}`,
    driftBars,
    "Were you rushing or dragging? https://glisso.org",
  ].join("\n")
}

/** Maps an accuracy percentage to a concise performance letter grade. */
export function gradeFromAccuracy(accuracy: number): "S" | "A" | "B" | "C" | "D" {
  if (accuracy >= 93) return "S"
  if (accuracy >= 82) return "A"
  if (accuracy >= 70) return "B"
  if (accuracy >= 55) return "C"
  return "D"
}

/** Summarizes a completed rhythm stage into counts, accuracy, and timing bias. */
export function summarizeStage(options: {
  pattern: RhythmPattern
  results: NoteResult[]
  tapMarks: TapMark[]
  strayTaps: number
  maxCombo: number
  score?: number
  blindCursor: boolean
  holdMode: boolean
}): StageSummary {
  const counts: Record<JudgmentKind, number> = {
    perfect: 0,
    good: 0,
    early: 0,
    late: 0,
    miss: 0,
  }
  for (const item of options.results) {
    counts[item.judgment] += 1
  }
  return {
    patternId: options.pattern.id,
    title: options.pattern.title,
    meter: options.pattern.meter,
    difficulty: options.pattern.difficulty,
    bpm: options.pattern.bpm,
    blindCursor: options.blindCursor,
    holdMode: options.holdMode,
    results: options.results,
    tapMarks: options.tapMarks,
    strayTaps: options.strayTaps,
    accuracy: computeAccuracy(options.results, options.strayTaps),
    score: options.score,
    maxCombo: options.maxCombo,
    avgDeltaMs: computeAvgDeltaMs(options.results),
    counts,
  }
}

/** Formats signed milliseconds for display (e.g., "+8ms", "-14ms", "0ms"). */
export function formatSignedMs(value: number): string {
  const rounded = Math.round(value)
  if (rounded > 0) return `+${rounded}ms`
  return `${rounded}ms`
}

/** Formats a Wordle-style shareable emoji scorecard for the completed Daily 5 run. */
export function formatDailyShareCard(options: {
  dateLabel: string
  summaries: StageSummary[]
  streak: number
}): string {
  const allResults = options.summaries.flatMap((s) => s.results)
  const totalStray = options.summaries.reduce((sum, s) => sum + s.strayTaps, 0)
  const totalAccuracy = computeAccuracy(allResults, totalStray)
  const avgDelta = computeAvgDeltaMs(allResults)
  const maeMs = computeMaeMs(allResults)
  const grade = gradeFromAccuracy(totalAccuracy)
  const rank = getMusicianRank({ accuracy: totalAccuracy, maeMs, avgDeltaMs: avgDelta })
  const issue = getDailyIssueNumber(options.dateLabel)
  const allPure = options.summaries.every((s) => s.blindCursor)
  const keycap = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣"]
  const rows = options.summaries.map((summary, idx) => {
    const emojis = summary.results.map((r) => JUDGMENT_META[r.judgment].emoji).join("")
    const extra = summary.strayTaps > 0 ? "🟥".repeat(Math.min(2, summary.strayTaps)) : ""
    return `${keycap[idx] ?? `${idx + 1}.`} [${summary.meter}] ${emojis}${extra} ${summary.accuracy}%`
  })
  const totalScore = options.summaries.reduce((sum, s) => sum + (s.score ?? 0), 0)
  const scorePart = totalScore > 0 ? ` · ${totalScore.toLocaleString()} pts` : ""
  const maePart = maeMs !== null ? ` · ±${maeMs}ms` : ""
  const streakPart = options.streak > 0 ? ` · Streak ${options.streak}` : ""
  const purePart = allPure ? " · PURE" : ""
  return [
    `Glisso Daily #${issue} · ${options.dateLabel}${purePart}`,
    `${rank.title} · ${totalAccuracy}% (${grade})${scorePart}${maePart}${streakPart}`,
    ...rows,
    "https://glisso.org",
  ].join("\n")
}

/** Formats a shareable summary card for an Endless Tempo Ramp run. */
export function formatEndlessShareCard(options: {
  round: number
  score: number
  maxBpm: number
  blindCursor: boolean
}): string {
  const purePart = options.blindCursor ? " · PURE" : ""
  return [
    `Glisso Endless Ramp${purePart}`,
    `Reached Round ${options.round} · ${options.maxBpm} BPM · Score ${options.score}`,
    "https://glisso.org",
  ].join("\n")
}

/** Encodes a custom Practice challenge into a compact URL hash string. */
export function encodeChallengeHash(payload: ChallengePayload): string {
  const params = new URLSearchParams()
  params.set("m", payload.m)
  params.set("d", payload.d)
  params.set("f", payload.f)
  params.set("b", String(payload.b))
  params.set("n", String(payload.n))
  params.set("l", String(payload.l))
  if (typeof payload.t === "number") params.set("t", String(payload.t))
  return `#challenge=${params.toString()}`
}

/** Safely parses a #challenge=... URL hash into a typed ChallengePayload. */
export function decodeChallengeHash(hash: string): ChallengePayload | null {
  if (!hash.startsWith("#challenge=")) return null
  const raw = hash.slice("#challenge=".length)
  const params = new URLSearchParams(raw)
  const m = params.get("m")
  const d = params.get("d")
  const f = params.get("f")
  const b = Number(params.get("b"))
  const n = Number(params.get("n"))
  const l = params.get("l")
  const tRaw = params.get("t")

  const validMeter = m === "4/4" || m === "3/4" || m === "6/8"
  const validDiff = d === "easy" || d === "medium" || d === "hard"
  const validFocus =
    f === "all" ||
    f === "dotted" ||
    f === "sixteenths" ||
    f === "triplets" ||
    f === "syncopation" ||
    f === "rests"

  if (!validMeter || !validDiff || !validFocus) return null
  if (!Number.isFinite(b) || b < MIN_BPM || b > MAX_BPM) return null
  if (!Number.isFinite(n) || n < 0) return null

  const payload: ChallengePayload = {
    m,
    d,
    f,
    b: Math.round(b),
    n: Math.floor(n),
    l: l === "1" ? 1 : 0,
  }
  if (tRaw !== null) {
    const tNum = Number(tRaw)
    if (Number.isFinite(tNum) && tNum >= 0 && tNum <= 100) {
      payload.t = Math.round(tNum)
    }
  }
  return payload
}

/** Sanitizes a player handle for safe inclusion in Ghost Duel URLs and display banners. */
export function sanitizePlayerName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/gu, "").slice(0, 12)
  return cleaned || "Rival"
}

/** Encodes a Ghost Duel head-to-head challenge with per-note rival timing offsets into a #duel= hash. */
export function encodeDuelHash(payload: DuelPayload): string {
  const params = new URLSearchParams()
  params.set("m", payload.m)
  params.set("d", payload.d)
  params.set("f", payload.f)
  params.set("b", String(payload.b))
  params.set("n", String(payload.n))
  params.set("l", String(payload.l))
  params.set("u", sanitizePlayerName(payload.u))
  params.set("a", String(Math.max(0, Math.min(100, Math.round(payload.a)))))
  params.set("p", String(Math.max(0, Math.min(180, Math.round(payload.p)))))
  params.set(
    "o",
    payload.o
      .map((val) =>
        val === null ? "x" : String(Math.max(-180, Math.min(180, Math.round(val)))),
      )
      .join(","),
  )
  return `#duel=${params.toString()}`
}

/** Safely parses a #duel=... URL hash into a typed DuelPayload for asynchronous PvP racing. */
export function decodeDuelHash(hash: string): DuelPayload | null {
  if (!hash.startsWith("#duel=")) return null
  const raw = hash.slice("#duel=".length)
  const params = new URLSearchParams(raw)
  const m = params.get("m")
  const d = params.get("d")
  const f = params.get("f")
  const b = Number(params.get("b"))
  const n = Number(params.get("n"))
  const l = params.get("l")
  const u = sanitizePlayerName(params.get("u") ?? "Rival")
  const a = Number(params.get("a"))
  const p = Number(params.get("p"))
  const oRaw = params.get("o")

  const validMeter = m === "4/4" || m === "3/4" || m === "6/8"
  const validDiff = d === "easy" || d === "medium" || d === "hard"
  const validFocus =
    f === "all" ||
    f === "dotted" ||
    f === "sixteenths" ||
    f === "triplets" ||
    f === "syncopation" ||
    f === "rests"

  if (!validMeter || !validDiff || !validFocus) return null
  if (!Number.isFinite(b) || b < MIN_BPM || b > MAX_BPM) return null
  if (!Number.isFinite(n) || n < 0) return null
  if (!Number.isFinite(a) || a < 0 || a > 100) return null
  if (!Number.isFinite(p) || p < 0 || p > 180) return null

  const offsets: Array<number | null> = oRaw
    ? oRaw.split(",").map((tok) => {
        if (tok === "x" || tok === "") return null
        const num = Number(tok)
        return Number.isFinite(num) ? Math.max(-180, Math.min(180, Math.round(num))) : null
      })
    : []

  return {
    m,
    d,
    f,
    b: Math.round(b),
    n: Math.floor(n),
    l: l === "1" ? 1 : 0,
    u,
    a: Math.round(a),
    p: Math.round(p),
    o: offsets.slice(0, 40),
  }
}

/** Strips unsafe HTML/control chars and clamps greeting card text fields. */
export function sanitizeCardText(raw: string, maxLen: number): string {
  return raw.replace(/[<>]/gu, "").replace(/\s+/gu, " ").trim().slice(0, maxLen)
}

/** Encodes a shareable Musical Greeting Card with recorded performance offsets into a #card= hash. */
export function encodeMusicalCardHash(payload: MusicalCardPayload): string {
  const params = new URLSearchParams()
  params.set("s", payload.s)
  params.set("to", sanitizeCardText(payload.to, 20) || "Friend")
  params.set("fr", sanitizeCardText(payload.fr, 16) || "Someone")
  params.set("w", sanitizeCardText(payload.w, 48))
  params.set("k", payload.k)
  params.set("a", String(Math.max(0, Math.min(100, Math.round(payload.a)))))
  params.set("p", String(Math.max(0, Math.min(180, Math.round(payload.p)))))
  params.set(
    "o",
    payload.o
      .slice(0, 120)
      .map((val) =>
        val === null ? "x" : String(Math.max(-180, Math.min(180, Math.round(val)))),
      )
      .join(","),
  )
  return `#card=${params.toString()}`
}

/** Safely parses a #card=... URL hash into a typed MusicalCardPayload. */
export function decodeMusicalCardHash(hash: string): MusicalCardPayload | null {
  if (!hash.startsWith("#card=")) return null
  const raw = hash.slice("#card=".length)
  const params = new URLSearchParams(raw)
  const s = params.get("s") ?? ""
  const to = sanitizeCardText(params.get("to") ?? "Friend", 20) || "Friend"
  const fr = sanitizeCardText(params.get("fr") ?? "Someone", 16) || "Someone"
  const w = sanitizeCardText(params.get("w") ?? "", 48)
  const kRaw = params.get("k")
  const k: SoundKit =
    kRaw === "piano" || kRaw === "rimshot" || kRaw === "marimba" || kRaw === "woodblock"
      ? kRaw
      : "piano"
  const a = Number(params.get("a"))
  const p = Number(params.get("p"))
  const oRaw = params.get("o")
  if (!/^[a-z0-9-]+$/u.test(s)) return null
  if (!Number.isFinite(a) || a < 0 || a > 100) return null
  if (!Number.isFinite(p) || p < 0 || p > 180) return null

  const offsets: Array<number | null> = oRaw
    ? oRaw.split(",").map((tok) => {
        if (tok === "x" || tok === "") return null
        const num = Number(tok)
        return Number.isFinite(num) ? Math.max(-180, Math.min(180, Math.round(num))) : null
      })
    : []

  return {
    s,
    to,
    fr,
    w,
    k,
    a: Math.round(a),
    p: Math.round(p),
    o: offsets.slice(0, 120),
  }
}

/** Formats a shareable text snippet accompanying a Musical Greeting Card link. */
export function formatSongShareText(options: {
  songTitle: string
  emoji: string
  to: string
  from: string
  wish: string
  accuracy: number
  grade: string
  url: string
}): string {
  return [
    `${options.emoji} A Musical Card for ${options.to} — "${options.songTitle}"`,
    options.wish ? `"${options.wish}"` : "",
    `Performed live by ${options.from} (${options.accuracy}% · ${options.grade})`,
    `Listen & play back: ${options.url}`,
  ]
    .filter(Boolean)
    .join("\n")
}

/** Formats a shareable challenge snippet accompanying a Ghost Duel link. */
export function formatDuelShareText(options: {
  playerName: string
  meter: Meter
  bpm: number
  accuracy: number
  maeMs: number
  url: string
}): string {
  const grade = gradeFromAccuracy(options.accuracy)
  return [
    `👻 Glisso Ghost Duel vs ${options.playerName}`,
    `Can you beat ${options.accuracy}% (${grade}) · ±${options.maeMs}ms on ${options.meter} at ${options.bpm} BPM?`,
    options.url,
  ].join("\n")
}

/** Formats a shareable text snippet accompanying a custom Practice challenge link. */
export function formatChallengeShareText(options: {
  meter: Meter
  difficulty: Difficulty
  bpm: number
  targetAccuracy?: number
  url: string
}): string {
  const targetPart =
    typeof options.targetAccuracy === "number" ? ` · Target ${options.targetAccuracy}%` : ""
  return [
    `🎵 Glisso Rhythm Challenge — ${options.meter} ${options.difficulty.toUpperCase()} · ${options.bpm} BPM${targetPart}`,
    options.url,
  ].join("\n")
}
