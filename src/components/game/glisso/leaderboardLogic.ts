import { classifyTiming, computeAccuracy, type NoteResult } from "./rhythmTypes"

export type LeaderboardBoard = "daily" | "song" | "endless" | "tempo"

export type StrictFilter = "all" | "standard" | "strict"

export type LeaderboardGrade = "S" | "A" | "B" | "C" | "D"

export type LeaderboardEntry = {
  rank: number
  playerName: string
  score: number
  accuracy: number
  grade: LeaderboardGrade
  maeMs: number
  strictTiming: boolean
  isCurrentPlayer?: boolean
  meta: Record<string, string | number>
  updatedAt: string
}

export type LeaderboardSubmission = {
  board: LeaderboardBoard
  boardKey: string
  playerToken: string
  playerName: string
  score: number
  accuracy: number
  grade: LeaderboardGrade
  maeMs: number
  strictTiming: boolean
  deltas: Array<number | null>
  strayTaps?: number
  meta?: Record<string, string | number>
}

export type ValidatedLeaderboardSubmission = {
  board: LeaderboardBoard
  boardKey: string
  playerToken: string
  playerName: string
  score: number
  accuracy: number
  grade: LeaderboardGrade
  maeMs: number
  strictTiming: boolean
  meta: Record<string, string | number>
}

export type LeaderboardResponse = {
  source: "global" | "local"
  board: LeaderboardBoard
  boardKey: string
  entries: LeaderboardEntry[]
  totalPlayers: number
  playerRank: number | null
}

export const VALID_SONG_IDS = [
  "ode-to-joy",
  "jingle-bells",
  "happy-birthday",
  "we-wish-christmas",
  "auld-lang-syne",
  "greensleeves",
  "fur-elise",
] as const

export const VALID_TEMPO_KEYS = ["80", "100", "120"] as const

const VALID_BOARDS = new Set<string>(["daily", "song", "endless", "tempo"])
const VALID_GRADES = new Set<string>(["S", "A", "B", "C", "D"])
const VALID_SONG_SET = new Set<string>(VALID_SONG_IDS)
const VALID_TEMPO_SET = new Set<string>(VALID_TEMPO_KEYS)
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/u
const PLAYER_TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/u

const MAX_SCORES: Record<LeaderboardBoard, number> = {
  daily: 60000,
  song: 40000,
  endless: 250000,
  tempo: 100,
}

const BLOCKED_TERMS = [
  "fuck",
  "shit",
  "bitch",
  "cunt",
  "nigger",
  "nigga",
  "faggot",
  "whore",
  "nazi",
  "hitler",
  "rape",
  "porn",
]

/** Normalizes a leaderboard nickname to safe display characters (max 16 chars). */
export function sanitizeLeaderboardName(raw: string): string {
  return raw
    .replace(/[^A-Za-z0-9 _.-]/gu, "")
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, 16)
}

function containsBlockedTerm(name: string): boolean {
  const lowered = name.toLowerCase().replace(/[^a-z0-9]/gu, "")
  return BLOCKED_TERMS.some((term) => lowered.includes(term))
}

/** Validates whether a board + key pair is allowed (UTC window for daily, known IDs for songs/tempo). */
export function isValidBoardKey(
  board: LeaderboardBoard,
  boardKey: string,
  nowUtc: Date = new Date(),
): boolean {
  if (board === "song") {
    return VALID_SONG_SET.has(boardKey)
  }
  if (board === "endless") {
    return boardKey === "all"
  }
  if (board === "tempo") {
    return VALID_TEMPO_SET.has(boardKey)
  }
  if (!DATE_KEY_RE.test(boardKey)) {
    return false
  }
  const parsed = new Date(`${boardKey}T00:00:00.000Z`)
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== boardKey) {
    return false
  }
  const todayMidnight = Date.UTC(
    nowUtc.getUTCFullYear(),
    nowUtc.getUTCMonth(),
    nowUtc.getUTCDate(),
  )
  const diffDays = (parsed.getTime() - todayMidnight) / 86400000
  return diffDays >= -8 && diffDays <= 1
}

function sanitizeMeta(raw: unknown): Record<string, string | number> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {}
  }
  const out: Record<string, string | number> = {}
  const entries = Object.entries(raw as Record<string, unknown>).slice(0, 6)
  for (const [k, v] of entries) {
    if (!/^[a-zA-Z0-9_]{1,20}$/u.test(k)) continue
    if (typeof v === "number" && Number.isFinite(v)) {
      out[k] = Math.round(v * 100) / 100
    } else if (typeof v === "string") {
      out[k] = v.replace(/[^A-Za-z0-9 _.,%+-]/gu, "").trim().slice(0, 32)
    }
  }
  return out
}

/** Validates and anti-cheat checks a leaderboard submission before storage. */
export function validateLeaderboardSubmission(
  input: unknown,
  nowUtc: Date = new Date(),
):
  | { ok: true; data: ValidatedLeaderboardSubmission }
  | { ok: false; error: string; status: 400 | 422 } {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { ok: false, error: "Invalid request payload.", status: 400 }
  }
  const body = input as Record<string, unknown>

  if (typeof body.board !== "string" || !VALID_BOARDS.has(body.board)) {
    return { ok: false, error: "Invalid leaderboard type.", status: 400 }
  }
  const board = body.board as LeaderboardBoard

  if (typeof body.boardKey !== "string" || !isValidBoardKey(board, body.boardKey, nowUtc)) {
    return { ok: false, error: "Invalid or expired leaderboard key.", status: 400 }
  }
  const boardKey = body.boardKey

  if (typeof body.playerToken !== "string" || !PLAYER_TOKEN_RE.test(body.playerToken)) {
    return { ok: false, error: "Invalid player token.", status: 400 }
  }
  const playerToken = body.playerToken

  if (typeof body.playerName !== "string") {
    return { ok: false, error: "Please enter a nickname.", status: 400 }
  }
  const playerName = sanitizeLeaderboardName(body.playerName)
  if (playerName.length < 2) {
    return { ok: false, error: "Nickname must be at least 2 characters.", status: 400 }
  }
  if (containsBlockedTerm(playerName)) {
    return { ok: false, error: "Please choose a different nickname.", status: 400 }
  }

  if (typeof body.score !== "number" || !Number.isFinite(body.score)) {
    return { ok: false, error: "Invalid score.", status: 400 }
  }
  const score = Math.round(body.score)
  if (score < 0 || score > MAX_SCORES[board]) {
    return { ok: false, error: "Score is out of allowed range.", status: 422 }
  }

  if (typeof body.accuracy !== "number" || !Number.isFinite(body.accuracy)) {
    return { ok: false, error: "Invalid accuracy.", status: 400 }
  }
  const accuracy = Math.round(body.accuracy)
  if (accuracy < 0 || accuracy > 100) {
    return { ok: false, error: "Accuracy must be between 0 and 100.", status: 422 }
  }

  if (typeof body.grade !== "string" || !VALID_GRADES.has(body.grade)) {
    return { ok: false, error: "Invalid grade.", status: 400 }
  }
  const grade = body.grade as LeaderboardGrade

  if (typeof body.maeMs !== "number" || !Number.isFinite(body.maeMs)) {
    return { ok: false, error: "Invalid timing error metric.", status: 400 }
  }
  const maeMs = Math.round(body.maeMs)
  if (maeMs < 0 || maeMs > 300) {
    return { ok: false, error: "Timing metric out of range.", status: 422 }
  }

  if (typeof body.strictTiming !== "boolean") {
    return { ok: false, error: "Invalid timing mode flag.", status: 400 }
  }
  const strictTiming = body.strictTiming

  const rawStray = body.strayTaps ?? 0
  if (typeof rawStray !== "number" || !Number.isFinite(rawStray) || rawStray < 0 || rawStray > 200) {
    return { ok: false, error: "Invalid stray tap count.", status: 400 }
  }
  const strayTaps = Math.round(rawStray)

  const meta = sanitizeMeta(body.meta)

  if (board === "endless") {
    const round = typeof meta.round === "number" ? Math.round(meta.round) : 0
    if (round < 1 || round > 100) {
      return { ok: false, error: "Endless round must be between 1 and 100.", status: 422 }
    }
    if (score > round * 4000 + 5000) {
      return { ok: false, error: "Endless score exceeds round ceiling.", status: 422 }
    }
    meta.round = round
  } else {
    if (!Array.isArray(body.deltas) || body.deltas.length < 4 || body.deltas.length > 250) {
      return { ok: false, error: "Missing timing samples for verification.", status: 400 }
    }
    const cleanDeltas: Array<number | null> = []
    const nonNull: number[] = []
    for (const sample of body.deltas) {
      if (sample === null) {
        cleanDeltas.push(null)
      } else if (typeof sample === "number" && Number.isFinite(sample) && Math.abs(sample) <= 350) {
        const rounded = Math.round(sample)
        cleanDeltas.push(rounded)
        nonNull.push(rounded)
      } else {
        return { ok: false, error: "Malformed timing sample.", status: 400 }
      }
    }

    if (nonNull.length >= 8 && nonNull.every((d) => d === 0)) {
      return { ok: false, error: "Automated zero-variance timing rejected.", status: 422 }
    }

    if (nonNull.length > 0) {
      const actualMae = Math.round(
        nonNull.reduce((acc, d) => acc + Math.abs(d), 0) / nonNull.length,
      )
      if (Math.abs(actualMae - maeMs) > 25) {
        return { ok: false, error: "Timing summary mismatch.", status: 422 }
      }
    }

    if (board === "daily" || board === "song") {
      const results: NoteResult[] = cleanDeltas.map((d, idx) => ({
        eventId: `v-${idx}`,
        judgment: d === null ? "miss" : classifyTiming(d, strictTiming),
        deltaMs: d,
        skillTag: "quarters",
      }))
      const recomputedAccuracy = computeAccuracy(results, strayTaps)
      if (accuracy > recomputedAccuracy + 5) {
        return { ok: false, error: "Accuracy verification failed.", status: 422 }
      }
    }
  }

  return {
    ok: true,
    data: {
      board,
      boardKey,
      playerToken,
      playerName,
      score,
      accuracy,
      grade,
      maeMs,
      strictTiming,
      meta,
    },
  }
}
