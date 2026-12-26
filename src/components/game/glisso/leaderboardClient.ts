import {
  validateLeaderboardSubmission,
  type LeaderboardBoard,
  type LeaderboardEntry,
  type LeaderboardResponse,
  type LeaderboardSubmission,
  type StrictFilter,
} from "./leaderboardLogic"

const LOCAL_LB_KEY = "glisso_lb_local_v1"
const LOCAL_MAX_PER_BOARD = 50
const REQUEST_TIMEOUT_MS = 4000

type LocalEntryRecord = Omit<LeaderboardEntry, "rank" | "isCurrentPlayer"> & {
  playerToken: string
}

type LocalStore = Record<string, LocalEntryRecord[]>

function bucketKey(board: LeaderboardBoard, boardKey: string): string {
  return `${board}:${boardKey}`
}

function readLocalStore(): LocalStore {
  if (typeof window === "undefined") return {}
  try {
    const raw = window.localStorage.getItem(LOCAL_LB_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as LocalStore
    }
  } catch {
    // Ignore storage read errors.
  }
  return {}
}

function writeLocalStore(store: LocalStore): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(LOCAL_LB_KEY, JSON.stringify(store))
  } catch {
    // Ignore quota errors.
  }
}

function sortRecords(records: LocalEntryRecord[]): LocalEntryRecord[] {
  return [...records].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    if (a.maeMs !== b.maeMs) return a.maeMs - b.maeMs
    return a.updatedAt.localeCompare(b.updatedAt)
  })
}

function getLocalResponse(options: {
  board: LeaderboardBoard
  boardKey: string
  strictFilter: StrictFilter
  playerToken: string
}): LeaderboardResponse {
  const store = readLocalStore()
  const list = store[bucketKey(options.board, options.boardKey)] ?? []
  const filtered = sortRecords(
    list.filter((row) => {
      if (options.strictFilter === "standard") return !row.strictTiming
      if (options.strictFilter === "strict") return row.strictTiming
      return true
    }),
  )
  const playerIdx = options.playerToken
    ? filtered.findIndex((row) => row.playerToken === options.playerToken)
    : -1
  const entries: LeaderboardEntry[] = filtered.slice(0, LOCAL_MAX_PER_BOARD).map((row, idx) => ({
    rank: idx + 1,
    playerName: row.playerName,
    score: row.score,
    accuracy: row.accuracy,
    grade: row.grade,
    maeMs: row.maeMs,
    strictTiming: row.strictTiming,
    isCurrentPlayer: options.playerToken !== "" && row.playerToken === options.playerToken,
    meta: row.meta,
    updatedAt: row.updatedAt,
  }))
  return {
    source: "local",
    board: options.board,
    boardKey: options.boardKey,
    entries,
    totalPlayers: filtered.length,
    playerRank: playerIdx >= 0 ? playerIdx + 1 : null,
  }
}

function upsertLocalRecord(submission: Omit<LocalEntryRecord, "updatedAt"> & {
  board: LeaderboardBoard
  boardKey: string
}): { rank: number | null; totalPlayers: number } {
  const store = readLocalStore()
  const key = bucketKey(submission.board, submission.boardKey)
  const current = [...(store[key] ?? [])]
  const nowIso = new Date().toISOString()
  const idx = current.findIndex(
    (row) =>
      row.playerToken === submission.playerToken &&
      row.strictTiming === submission.strictTiming,
  )
  if (idx >= 0) {
    const existing = current[idx]
    if (existing) {
      const isBetter =
        submission.score > existing.score ||
        (submission.score === existing.score && submission.maeMs < existing.maeMs)
      current[idx] = {
        ...existing,
        playerName: submission.playerName,
        score: isBetter ? submission.score : existing.score,
        accuracy: isBetter ? submission.accuracy : existing.accuracy,
        grade: isBetter ? submission.grade : existing.grade,
        maeMs: isBetter ? submission.maeMs : existing.maeMs,
        meta: isBetter ? submission.meta : existing.meta,
        updatedAt: nowIso,
      }
    }
  } else {
    current.push({
      playerToken: submission.playerToken,
      playerName: submission.playerName,
      score: submission.score,
      accuracy: submission.accuracy,
      grade: submission.grade,
      maeMs: submission.maeMs,
      strictTiming: submission.strictTiming,
      meta: submission.meta,
      updatedAt: nowIso,
    })
  }
  const sorted = sortRecords(current).slice(0, LOCAL_MAX_PER_BOARD)
  store[key] = sorted
  writeLocalStore(store)
  const rankIdx = sorted.findIndex((row) => row.playerToken === submission.playerToken)
  return { rank: rankIdx >= 0 ? rankIdx + 1 : null, totalPlayers: sorted.length }
}

/** Fetches the Top 50 leaderboard from Cloudflare Worker/D1, falling back to local preview storage. */
export async function fetchLeaderboard(options: {
  board: LeaderboardBoard
  boardKey: string
  strictFilter: StrictFilter
  playerToken: string
}): Promise<LeaderboardResponse> {
  if (typeof window === "undefined") {
    return {
      source: "local",
      board: options.board,
      boardKey: options.boardKey,
      entries: [],
      totalPlayers: 0,
      playerRank: null,
    }
  }

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const params = new URLSearchParams({
      board: options.board,
      key: options.boardKey,
      strict: options.strictFilter,
    })
    if (options.playerToken) params.set("token", options.playerToken)
    const response = await fetch(`/api/leaderboard?${params.toString()}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    })
    if (response.ok) {
      const data = (await response.json()) as LeaderboardResponse
      if (data && Array.isArray(data.entries)) {
        return { ...data, source: "global" }
      }
    }
  } catch {
    // Worker/D1 unavailable in local Next dev; fall through to local preview.
  } finally {
    window.clearTimeout(timer)
  }

  return getLocalResponse(options)
}

/** Validates and submits a score to Cloudflare Worker/D1, with local preview fallback when D1 is unbound. */
export async function submitLeaderboardScore(payload: LeaderboardSubmission): Promise<{
  ok: boolean
  source: "global" | "local"
  rank: number | null
  totalPlayers: number
  error?: string
}> {
  const validated = validateLeaderboardSubmission(payload)
  if (!validated.ok) {
    return { ok: false, source: "local", rank: null, totalPlayers: 0, error: validated.error }
  }
  const d = validated.data

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const response = await fetch("/api/leaderboard", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    })
    if (response.ok) {
      const result = (await response.json()) as {
        ok?: boolean
        rank?: number | null
        totalPlayers?: number
      }
      upsertLocalRecord(d)
      return {
        ok: true,
        source: "global",
        rank: result.rank ?? null,
        totalPlayers: result.totalPlayers ?? 1,
      }
    }
    if (response.status === 400 || response.status === 422 || response.status === 429) {
      const errBody = (await response.json().catch(() => ({}))) as { error?: string }
      return {
        ok: false,
        source: "global",
        rank: null,
        totalPlayers: 0,
        error: errBody.error ?? "Could not submit score.",
      }
    }
  } catch {
    // Network or local dev without Worker: save into local preview board below.
  } finally {
    window.clearTimeout(timer)
  }

  const localRes = upsertLocalRecord(d)
  return {
    ok: true,
    source: "local",
    rank: localRes.rank,
    totalPlayers: localRes.totalPlayers,
  }
}
