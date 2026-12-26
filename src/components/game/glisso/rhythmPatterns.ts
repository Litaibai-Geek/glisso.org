import {
  getMeterSpec,
  type Difficulty,
  type Meter,
  type NoteTicks,
  type RhythmEvent,
  type RhythmPattern,
  type SkillCategory,
  type SkillFocus,
} from "./rhythmTypes"

type Token = {
  ticks: NoteTicks
  isRest?: boolean
  isDotted?: boolean
  isTriplet?: boolean
  tiedToNext?: boolean
  tiedFromPrev?: boolean
  skillTag: SkillCategory
}

type Cell = {
  id: string
  label: string
  ticks: 12 | 18 | 24
  tokens: Token[]
  tier: Difficulty
  tags: SkillFocus[]
}

const N = (
  ticks: NoteTicks,
  skillTag: SkillCategory,
  opts?: { isDotted?: boolean; isTriplet?: boolean; tiedToNext?: boolean; tiedFromPrev?: boolean },
): Token => ({
  ticks,
  isRest: false,
  isDotted: Boolean(opts?.isDotted),
  isTriplet: Boolean(opts?.isTriplet),
  tiedToNext: Boolean(opts?.tiedToNext),
  tiedFromPrev: Boolean(opts?.tiedFromPrev),
  skillTag,
})

const R = (ticks: NoteTicks): Token => ({
  ticks,
  isRest: true,
  isDotted: false,
  isTriplet: false,
  tiedToNext: false,
  tiedFromPrev: false,
  skillTag: "rests",
})

// --- Simple meter cells (4/4: 48 ticks/bar, 3/4: 36 ticks/bar; 1 quarter = 12 ticks) ---
const SIMPLE_CELLS: Cell[] = [
  { id: "q", label: "Quarters", ticks: 12, tier: "easy", tags: ["all"], tokens: [N(12, "quarters")] },
  { id: "ee", label: "Eighth Pairs", ticks: 12, tier: "easy", tags: ["all"], tokens: [N(6, "eighths"), N(6, "eighths")] },
  { id: "qr", label: "Quarter Rest", ticks: 12, tier: "easy", tags: ["all", "rests"], tokens: [R(12)] },
  { id: "er-e", label: "Upbeat Eighth", ticks: 12, tier: "easy", tags: ["all", "rests", "syncopation"], tokens: [R(6), N(6, "rests")] },
  { id: "e-er", label: "Short Eighth", ticks: 12, tier: "easy", tags: ["all", "rests"], tokens: [N(6, "eighths"), R(6)] },
  { id: "half", label: "Half Note", ticks: 24, tier: "easy", tags: ["all"], tokens: [N(24, "quarters")] },
  {
    id: "dq-e",
    label: "Dotted Quarter",
    ticks: 24,
    tier: "medium",
    tags: ["all", "dotted"],
    tokens: [N(18, "dotted", { isDotted: true }), N(6, "dotted")],
  },
  {
    id: "dq-er",
    label: "Dotted + Rest",
    ticks: 24,
    tier: "medium",
    tags: ["all", "dotted", "rests"],
    tokens: [N(18, "dotted", { isDotted: true }), R(6)],
  },
  {
    id: "sync-eqe",
    label: "Syncopation",
    ticks: 24,
    tier: "medium",
    tags: ["all", "syncopation"],
    tokens: [N(6, "syncopation"), N(12, "syncopation"), N(6, "syncopation")],
  },
  {
    id: "tied-sync",
    label: "Tied Syncopation",
    ticks: 24,
    tier: "medium",
    tags: ["all", "syncopation"],
    tokens: [
      N(6, "syncopation"),
      N(6, "syncopation", { tiedToNext: true }),
      N(6, "syncopation", { tiedFromPrev: true }),
      N(6, "syncopation"),
    ],
  },
  {
    id: "e-ss",
    label: "Eighth + Sixteenths",
    ticks: 12,
    tier: "medium",
    tags: ["all", "sixteenths"],
    tokens: [N(6, "eighths"), N(3, "sixteenths"), N(3, "sixteenths")],
  },
  {
    id: "ss-e",
    label: "Sixteenths + Eighth",
    ticks: 12,
    tier: "medium",
    tags: ["all", "sixteenths"],
    tokens: [N(3, "sixteenths"), N(3, "sixteenths"), N(6, "eighths")],
  },
  {
    id: "trip",
    label: "Eighth Triplets",
    ticks: 12,
    tier: "medium",
    tags: ["all", "triplets"],
    tokens: [
      N(4, "triplets", { isTriplet: true }),
      N(4, "triplets", { isTriplet: true }),
      N(4, "triplets", { isTriplet: true }),
    ],
  },
  {
    id: "ssss",
    label: "Sixteenth Run",
    ticks: 12,
    tier: "hard",
    tags: ["all", "sixteenths"],
    tokens: [N(3, "sixteenths"), N(3, "sixteenths"), N(3, "sixteenths"), N(3, "sixteenths")],
  },
  {
    id: "de-s",
    label: "Dotted Eighth",
    ticks: 12,
    tier: "hard",
    tags: ["all", "dotted", "sixteenths"],
    tokens: [N(9, "dotted", { isDotted: true }), N(3, "dotted")],
  },
  {
    id: "s-de",
    label: "Reverse Dotted",
    ticks: 12,
    tier: "hard",
    tags: ["all", "dotted", "sixteenths", "syncopation"],
    tokens: [N(3, "dotted"), N(9, "dotted", { isDotted: true })],
  },
  {
    id: "s-e-s",
    label: "Inside Syncopation",
    ticks: 12,
    tier: "hard",
    tags: ["all", "sixteenths", "syncopation"],
    tokens: [N(3, "syncopation"), N(6, "syncopation"), N(3, "syncopation")],
  },
  {
    id: "er-ss",
    label: "Rest + Sixteenths",
    ticks: 12,
    tier: "hard",
    tags: ["all", "sixteenths", "rests"],
    tokens: [R(6), N(3, "sixteenths"), N(3, "sixteenths")],
  },
  {
    id: "sr-sss",
    label: "Sixteenth Rest",
    ticks: 12,
    tier: "hard",
    tags: ["all", "sixteenths", "rests"],
    tokens: [R(3), N(3, "sixteenths"), N(3, "sixteenths"), N(3, "sixteenths")],
  },
  {
    id: "dq-ss",
    label: "Dotted + Sixteenths",
    ticks: 24,
    tier: "hard",
    tags: ["all", "dotted", "sixteenths"],
    tokens: [N(18, "dotted", { isDotted: true }), N(3, "sixteenths"), N(3, "sixteenths")],
  },
  {
    id: "tied-dq-trip",
    label: "Tied Triplet",
    ticks: 24,
    tier: "hard",
    tags: ["all", "triplets", "syncopation"],
    tokens: [
      N(12, "quarters", { tiedToNext: true }),
      N(4, "triplets", { isTriplet: true, tiedFromPrev: true }),
      N(4, "triplets", { isTriplet: true }),
      N(4, "triplets", { isTriplet: true }),
    ],
  },
]

// --- Compound 6/8 cells (36 ticks/bar = two 18-tick dotted-quarter groups) ---
const COMPOUND_CELLS: Cell[] = [
  {
    id: "c-dq",
    label: "Dotted Quarter",
    ticks: 18,
    tier: "easy",
    tags: ["all", "dotted"],
    tokens: [N(18, "dotted", { isDotted: true })],
  },
  {
    id: "c-eee",
    label: "Three Eighths",
    ticks: 18,
    tier: "easy",
    tags: ["all"],
    tokens: [N(6, "eighths"), N(6, "eighths"), N(6, "eighths")],
  },
  {
    id: "c-qe",
    label: "Long-Short 6/8",
    ticks: 18,
    tier: "easy",
    tags: ["all", "syncopation"],
    tokens: [N(12, "quarters"), N(6, "eighths")],
  },
  {
    id: "c-dqr",
    label: "Compound Rest",
    ticks: 18,
    tier: "easy",
    tags: ["all", "rests"],
    tokens: [R(18)],
  },
  {
    id: "c-eq",
    label: "Short-Long 6/8",
    ticks: 18,
    tier: "medium",
    tags: ["all", "syncopation"],
    tokens: [N(6, "syncopation"), N(12, "syncopation")],
  },
  {
    id: "c-er-ee",
    label: "6/8 Offbeat",
    ticks: 18,
    tier: "medium",
    tags: ["all", "rests", "syncopation"],
    tokens: [R(6), N(6, "eighths"), N(6, "eighths")],
  },
  {
    id: "c-e-er-e",
    label: "6/8 Skip",
    ticks: 18,
    tier: "medium",
    tags: ["all", "rests", "syncopation"],
    tokens: [N(6, "eighths"), R(6), N(6, "eighths")],
  },
  {
    id: "c-dese",
    label: "6/8 Dotted Lilt",
    ticks: 18,
    tier: "hard",
    tags: ["all", "dotted", "sixteenths"],
    tokens: [N(9, "dotted", { isDotted: true }), N(3, "sixteenths"), N(6, "eighths")],
  },
  {
    id: "c-esse",
    label: "6/8 Sixteenths",
    ticks: 18,
    tier: "hard",
    tags: ["all", "sixteenths"],
    tokens: [N(6, "eighths"), N(3, "sixteenths"), N(3, "sixteenths"), N(6, "eighths")],
  },
  {
    id: "c-ssee",
    label: "6/8 Run",
    ticks: 18,
    tier: "hard",
    tags: ["all", "sixteenths"],
    tokens: [N(3, "sixteenths"), N(3, "sixteenths"), N(6, "eighths"), N(6, "eighths")],
  },
]

// Melodic C-major scale steps relative to B4 (middle line = step 0).
const MELODY_PALETTE: ReadonlyArray<{ step: number; midi: number }> = [
  { step: -3, midi: 65 }, // F4
  { step: -2, midi: 67 }, // G4
  { step: -1, midi: 69 }, // A4
  { step: 0, midi: 71 },  // B4 (middle line)
  { step: 1, midi: 72 },  // C5
  { step: 2, midi: 74 },  // D5
  { step: 3, midi: 76 },  // E5
]

const DAILY_STAGE_SPECS: ReadonlyArray<{
  title: string
  meter: Meter
  difficulty: Difficulty
  bpm: number
  mustInclude: string[]
}> = [
  {
    title: "Pulse & Rests",
    meter: "4/4",
    difficulty: "easy",
    bpm: 86,
    mustInclude: ["ee", "qr"],
  },
  {
    title: "Waltz 3/4 Groove",
    meter: "3/4",
    difficulty: "easy",
    bpm: 92,
    mustInclude: ["dq-e", "er-e"],
  },
  {
    title: "Tied Syncopation",
    meter: "4/4",
    difficulty: "medium",
    bpm: 96,
    mustInclude: ["tied-sync", "dq-e"],
  },
  {
    title: "Compound 6/8 Lilt",
    meter: "6/8",
    difficulty: "medium",
    bpm: 72,
    mustInclude: ["c-eee", "c-eq"],
  },
  {
    title: "Triplets & Sixteenths",
    meter: "4/4",
    difficulty: "hard",
    bpm: 100,
    mustInclude: ["trip", "de-s"],
  },
]

const PRACTICE_TITLES: Record<Difficulty, string[]> = {
  easy: ["Pulse Drill", "Pocket Read", "Rest & Groove", "Steady Beat"],
  medium: ["Dotted Flow", "Syncopated Etude", "Triplet Swing", "Tied Groove"],
  hard: ["Precision Run", "Virtuoso Read", "Dotted Sixteenth", "Encore Study"],
}

/** Returns today's canonical UTC date key in YYYY-MM-DD format. */
export function getUtcDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10)
}

/** Returns an array of UTC date keys starting from today going backwards. */
export function getPastUtcDates(count: number, reference = new Date()): string[] {
  const keys: string[] = []
  for (let i = 0; i < count; i += 1) {
    const d = new Date(reference.getTime())
    d.setUTCHours(0, 0, 0, 0)
    d.setUTCDate(d.getUTCDate() - i)
    keys.push(d.toISOString().slice(0, 10))
  }
  return keys
}

/** Computes a deterministic 32-bit FNV-1a hash from an arbitrary string seed. */
export function hashSeed(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function createPrng(seed: number): () => number {
  let state = seed >>> 0 || 0x9e3779b9
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function tierRank(tier: Difficulty): number {
  if (tier === "easy") return 1
  if (tier === "medium") return 2
  return 3
}

function getCandidatePool(meter: Meter, difficulty: Difficulty, focus: SkillFocus): Cell[] {
  const base = meter === "6/8" ? COMPOUND_CELLS : SIMPLE_CELLS
  const maxRank = tierRank(difficulty)
  let pool = base.filter((cell) => tierRank(cell.tier) <= maxRank)
  if (focus !== "all") {
    const focused = base.filter((cell) => cell.tags.includes(focus))
    const basic = base.filter((cell) => cell.tier === "easy")
    pool = [...focused, ...basic]
  }
  return pool.length > 0 ? pool : base
}

function fillBar(options: {
  meter: Meter
  pool: Cell[]
  fullPool: Cell[]
  rand: () => number
  requireCellId?: string
  barIndex: number
}): { tokens: Token[]; labels: string[] } {
  const spec = getMeterSpec(options.meter)
  const chosen: Cell[] = []
  let remaining = spec.ticksPerBar
  let requiredPlaced = !options.requireCellId

  while (remaining > 0) {
    let candidates = options.pool.filter((cell) => cell.ticks <= remaining)
    if (candidates.length === 0) {
      candidates = options.fullPool.filter((cell) => cell.ticks <= remaining)
    }
    if (options.barIndex === 0 && remaining === spec.ticksPerBar) {
      const withDownbeat = candidates.filter((cell) => !cell.tokens[0]?.isRest)
      if (withDownbeat.length > 0) candidates = withDownbeat
    }
    if (!requiredPlaced && options.requireCellId) {
      const req = options.fullPool.find(
        (cell) => cell.id === options.requireCellId && cell.ticks <= remaining,
      )
      if (req && (remaining === req.ticks || options.rand() < 0.72)) {
        chosen.push(req)
        remaining -= req.ticks
        requiredPlaced = true
        continue
      }
    }
    const picked = candidates[Math.floor(options.rand() * candidates.length)] ?? candidates[0]
    if (!picked) break
    const prev = chosen[chosen.length - 1]
    if (
      prev &&
      prev.tokens.every((t) => t.isRest) &&
      picked.tokens.every((t) => t.isRest)
    ) {
      const nonRest = candidates.filter((cell) => cell.tokens.some((t) => !t.isRest))
      const fallback = nonRest[Math.floor(options.rand() * nonRest.length)] ?? picked
      chosen.push(fallback)
      remaining -= fallback.ticks
      continue
    }
    chosen.push(picked)
    remaining -= picked.ticks
  }

  const tokens = chosen.flatMap((cell) => cell.tokens)
  const labels = chosen.filter((cell) => cell.id !== "q" && cell.id !== "c-dq").map((cell) => cell.label)
  return { tokens, labels }
}

function assignMelodyAndSustain(events: RhythmEvent[], rand: () => number): RhythmEvent[] {
  let paletteIdx = 3 // Start around B4
  for (let i = 0; i < events.length; i += 1) {
    const ev = events[i]
    if (!ev || ev.isRest) continue
    if (ev.tiedFromPrev) {
      const prev = events[i - 1]
      if (prev && !prev.isRest) {
        ev.pitchStep = prev.pitchStep
        ev.midiNote = prev.midiNote
      }
      continue
    }
    const move = Math.floor(rand() * 3) - 1 // -1, 0, +1 stepwise contour
    paletteIdx = Math.max(0, Math.min(MELODY_PALETTE.length - 1, paletteIdx + move))
    const note = MELODY_PALETTE[paletteIdx] ?? MELODY_PALETTE[3]
    if (note) {
      ev.pitchStep = note.step
      ev.midiNote = note.midi
    }
  }

  for (let i = 0; i < events.length; i += 1) {
    const ev = events[i]
    if (!ev || ev.isRest || ev.tiedFromPrev) continue
    let sustain = ev.ticks
    let cursor = i
    while (events[cursor]?.tiedToNext) {
      const next = events[cursor + 1]
      if (!next || !next.tiedFromPrev) break
      sustain += next.ticks
      cursor += 1
    }
    ev.sustainTicks = sustain
  }

  return events
}

function buildPattern(options: {
  id: string
  title: string
  meter: Meter
  difficulty: Difficulty
  focus: SkillFocus
  bpm: number
  seed: number
  mustInclude?: string[]
}): RhythmPattern {
  const rand = createPrng(options.seed)
  const spec = getMeterSpec(options.meter)
  const fullPool = options.meter === "6/8" ? COMPOUND_CELLS : SIMPLE_CELLS
  const pool = getCandidatePool(options.meter, options.difficulty, options.focus)
  const bars = 2
  const events: RhythmEvent[] = []
  const subtitleParts = new Set<string>()
  let cursorTick = 0

  for (let bar = 0; bar < bars; bar += 1) {
    const req = options.mustInclude?.[bar]
    const filled = fillBar({
      meter: options.meter,
      pool,
      fullPool,
      rand,
      requireCellId: req,
      barIndex: bar,
    })
    for (const label of filled.labels) subtitleParts.add(label)
    let barTick = 0
    for (let i = 0; i < filled.tokens.length; i += 1) {
      const token = filled.tokens[i]
      if (!token) continue
      const startTick = cursorTick + barTick
      events.push({
        id: `${options.id}-b${bar}-t${barTick}-${i}`,
        bar,
        startTick,
        ticks: token.ticks,
        isRest: Boolean(token.isRest),
        isDotted: Boolean(token.isDotted),
        isTriplet: Boolean(token.isTriplet),
        tiedToNext: Boolean(token.tiedToNext),
        tiedFromPrev: Boolean(token.tiedFromPrev),
        sustainTicks: token.ticks,
        pitchStep: 0,
        midiNote: 71,
        skillTag: token.skillTag,
        startBeat: startTick / spec.ticksPerPulse,
      })
      barTick += token.ticks
    }
    cursorTick += spec.ticksPerBar
  }

  assignMelodyAndSustain(events, rand)

  const playableCount = events.filter((e) => !e.isRest && !e.tiedFromPrev).length
  const featureList = [...subtitleParts].slice(0, 3)
  return {
    id: options.id,
    title: options.title,
    subtitle: featureList.length > 0 ? featureList.join(" · ") : "Steady Groove",
    meter: options.meter,
    difficulty: options.difficulty,
    bpm: options.bpm,
    bars,
    ticksPerBar: spec.ticksPerBar,
    totalTicks: bars * spec.ticksPerBar,
    totalBeats: bars * spec.pulsesPerBar,
    events,
    playableCount,
    hasTriplets: events.some((e) => e.isTriplet),
    hasTies: events.some((e) => e.tiedToNext || e.tiedFromPrev),
  }
}

/** Generates the globally shared 5-stage Daily rhythm sequence for a given UTC date key. */
export function buildDailyPatterns(utcDateKey: string): RhythmPattern[] {
  return DAILY_STAGE_SPECS.map((spec, idx) => {
    const seed = hashSeed(`glisso-daily-v2-${utcDateKey}-stage-${idx + 1}`)
    return buildPattern({
      id: `daily-${utcDateKey}-${idx + 1}`,
      title: `${spec.meter} · ${spec.title}`,
      meter: spec.meter,
      difficulty: spec.difficulty,
      focus: "all",
      bpm: spec.bpm,
      seed,
      mustInclude: spec.mustInclude,
    })
  })
}

/** Generates a customizable Practice rhythm chart for the selected meter, focus, difficulty, and BPM. */
export function buildPracticePattern(options: {
  difficulty: Difficulty
  meter: Meter
  focus: SkillFocus
  bpm: number
  nonce: number
}): RhythmPattern {
  const seed = hashSeed(
    `glisso-practice-v2-${options.meter}-${options.difficulty}-${options.focus}-${options.bpm}-${options.nonce}`,
  )
  const titles = PRACTICE_TITLES[options.difficulty]
  const baseTitle = titles[options.nonce % titles.length] ?? "Practice Drill"
  const pool = getCandidatePool(options.meter, options.difficulty, options.focus)
  const focusedCells =
    options.focus === "all"
      ? pool.filter((c) => c.tier === options.difficulty)
      : pool.filter((c) => c.tags.includes(options.focus))
  const pickPool = focusedCells.length > 0 ? focusedCells : pool
  const mustInclude = [
    pickPool[options.nonce % pickPool.length]?.id ?? "",
    pickPool[(options.nonce + 1) % pickPool.length]?.id ?? "",
  ].filter(Boolean)

  const focusLabel = options.focus === "all" ? "" : ` (${options.focus})`
  return buildPattern({
    id: `practice-${options.meter}-${options.difficulty}-${options.focus}-${options.nonce}`,
    title: `${options.meter} ${baseTitle}${focusLabel}`,
    meter: options.meter,
    difficulty: options.difficulty,
    focus: options.focus,
    bpm: options.bpm,
    seed,
    mustInclude,
  })
}

/** Generates the next Endless Tempo Ramp stage, smoothly escalating tempo, difficulty, and meter. */
export function buildEndlessPattern(options: { round: number; seed: number }): RhythmPattern {
  const round = Math.max(1, options.round)
  const bpm = Math.min(150, 80 + (round - 1) * 4)
  const difficulty: Difficulty = round >= 7 ? "hard" : round >= 4 ? "medium" : "easy"
  const meterCycle: Meter[] = ["4/4", "4/4", "3/4", "4/4", "6/8"]
  const meter: Meter = round >= 7 ? (meterCycle[(round - 1) % meterCycle.length] ?? "4/4") : round === 5 ? "3/4" : "4/4"
  const effectiveBpm = meter === "6/8" ? Math.min(108, Math.max(64, Math.round(bpm * 0.72))) : bpm
  return buildPattern({
    id: `endless-r${round}-${options.seed}`,
    title: `Round ${round} · ${meter} Ramp`,
    meter,
    difficulty,
    focus: "all",
    bpm: effectiveBpm,
    seed: hashSeed(`glisso-endless-${options.seed}-r${round}`),
  })
}
