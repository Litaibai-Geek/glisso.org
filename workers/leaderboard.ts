import {
  isValidBoardKey,
  validateLeaderboardSubmission,
  type LeaderboardBoard,
  type LeaderboardEntry,
  type LeaderboardGrade,
  type StrictFilter,
} from "../src/components/game/glisso/leaderboardLogic"
import {
  generateShortCardId,
  isValidShortCardId,
  validateSharedCardRecord,
} from "../src/components/game/glisso/sharedCardLogic"
import { isConsentRequiredCountry } from "../src/utils/ConsentRegion"

interface CfRequest extends Request {
  cf?: {
    country?: string
  }
}

interface D1Result<T> {
  results: T[]
  success: boolean
}

interface D1PreparedStatement {
  bind(...values: Array<string | number | null>): D1PreparedStatement
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>
  run(): Promise<D1Result<unknown>>
}

interface D1Database {
  prepare(query: string): D1PreparedStatement
}

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>
}

interface LeaderboardEnv {
  ASSETS: AssetsFetcher
  DB?: D1Database
}

type LeaderboardRow = {
  player_token: string
  player_name: string
  score: number
  accuracy: number
  grade: string
  mae_ms: number
  strict_timing: number
  meta_json: string
  updated_at: string
}

const MAX_BODY_BYTES = 8192
const COOLDOWN_MS = 3000
const TOP_LIMIT = 50
const VALID_BOARDS = new Set<string>(["daily", "song", "endless", "tempo"])
const VALID_FILTERS = new Set<string>(["all", "standard", "strict"])
let sharedCardsReady = false

async function ensureSharedCardsTable(db: D1Database): Promise<void> {
  if (sharedCardsReady) return
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS shared_cards (
        id TEXT PRIMARY KEY,
        kind TEXT NOT NULL CHECK (kind IN ('card', 'duel')),
        payload_json TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      )`,
    )
    .run()
  sharedCardsReady = true
}

async function handleCreateCard(request: Request, env: LeaderboardEnv): Promise<Response> {
  if (!env.DB) {
    return jsonResponse({ error: "D1 binding not configured." }, 503)
  }

  const bodyResult = await readBoundedBody(request)
  if (!bodyResult.ok) {
    return jsonResponse({ error: "Request payload too large." }, 413)
  }

  let rawJson: unknown
  try {
    rawJson = JSON.parse(bodyResult.text)
  } catch {
    return jsonResponse({ error: "Invalid JSON body." }, 400)
  }

  const validated = validateSharedCardRecord(rawJson)
  if (!validated.ok) {
    return jsonResponse({ error: validated.error }, validated.status)
  }

  await ensureSharedCardsTable(env.DB)
  const payloadJson = JSON.stringify(validated.data.payload)

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const id = generateShortCardId(7)
    try {
      await env.DB.prepare("INSERT INTO shared_cards (id, kind, payload_json) VALUES (?, ?, ?)")
        .bind(id, validated.data.kind, payloadJson)
        .run()
      return jsonResponse({ ok: true, id }, 201)
    } catch {
      // Retry on rare primary-key collision.
    }
  }

  return jsonResponse({ error: "Could not allocate short card link." }, 500)
}

async function handleGetCard(id: string, env: LeaderboardEnv): Promise<Response> {
  if (!env.DB) {
    return jsonResponse({ error: "D1 binding not configured." }, 503)
  }
  if (!isValidShortCardId(id)) {
    return jsonResponse({ error: "Invalid short card id." }, 400)
  }

  await ensureSharedCardsTable(env.DB)
  const row = await env.DB.prepare("SELECT kind, payload_json FROM shared_cards WHERE id = ?")
    .bind(id)
    .first<{ kind: string; payload_json: string }>()
  if (!row) {
    return jsonResponse({ error: "Shared card not found." }, 404)
  }

  let payload: unknown
  try {
    payload = JSON.parse(row.payload_json)
  } catch {
    return jsonResponse({ error: "Stored card data is invalid." }, 500)
  }

  return new Response(JSON.stringify({ ok: true, id, kind: row.kind, payload }), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  })
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  })
}

function parseMeta(raw: string): Record<string, string | number> {
  try {
    const parsed = JSON.parse(raw) as unknown
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, string | number>
    }
  } catch {
    // Ignore malformed metadata JSON.
  }
  return {}
}

async function readBoundedBody(request: Request): Promise<{ ok: true; text: string } | { ok: false }> {
  const declared = Number(request.headers.get("content-length") ?? "0")
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return { ok: false }
  }
  if (!request.body) {
    return { ok: true, text: "" }
  }
  const reader = request.body.getReader()
  const decoder = new TextDecoder()
  let totalBytes = 0
  let text = ""
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    totalBytes += value.byteLength
    if (totalBytes > MAX_BODY_BYTES) {
      await reader.cancel()
      return { ok: false }
    }
    text += decoder.decode(value, { stream: true })
  }
  text += decoder.decode()
  return { ok: true, text }
}

async function computeRankAndTotal(options: {
  db: D1Database
  board: LeaderboardBoard
  boardKey: string
  strictFilter: StrictFilter
  playerToken: string
}): Promise<{ rank: number | null; totalPlayers: number }> {
  const hasStrict = options.strictFilter !== "all"
  const strictVal = options.strictFilter === "strict" ? 1 : 0

  const countStmt = hasStrict
    ? options.db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM leaderboard_entries WHERE board = ? AND board_key = ? AND strict_timing = ?",
        )
        .bind(options.board, options.boardKey, strictVal)
    : options.db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM leaderboard_entries WHERE board = ? AND board_key = ?",
        )
        .bind(options.board, options.boardKey)
  const countRow = await countStmt.first<{ cnt: number }>()
  const totalPlayers = Number(countRow?.cnt ?? 0)

  if (!options.playerToken) {
    return { rank: null, totalPlayers }
  }

  const meStmt = hasStrict
    ? options.db
        .prepare(
          "SELECT score, mae_ms, updated_at FROM leaderboard_entries WHERE board = ? AND board_key = ? AND player_token = ? AND strict_timing = ? ORDER BY score DESC, mae_ms ASC, updated_at ASC LIMIT 1",
        )
        .bind(options.board, options.boardKey, options.playerToken, strictVal)
    : options.db
        .prepare(
          "SELECT score, mae_ms, updated_at FROM leaderboard_entries WHERE board = ? AND board_key = ? AND player_token = ? ORDER BY score DESC, mae_ms ASC, updated_at ASC LIMIT 1",
        )
        .bind(options.board, options.boardKey, options.playerToken)

  const me = await meStmt.first<{ score: number; mae_ms: number; updated_at: string }>()
  if (!me) {
    return { rank: null, totalPlayers }
  }

  const aheadStmt = hasStrict
    ? options.db
        .prepare(
          "SELECT COUNT(*) AS ahead FROM leaderboard_entries WHERE board = ? AND board_key = ? AND strict_timing = ? AND (score > ? OR (score = ? AND mae_ms < ?) OR (score = ? AND mae_ms = ? AND updated_at < ?))",
        )
        .bind(
          options.board,
          options.boardKey,
          strictVal,
          me.score,
          me.score,
          me.mae_ms,
          me.score,
          me.mae_ms,
          me.updated_at,
        )
    : options.db
        .prepare(
          "SELECT COUNT(*) AS ahead FROM leaderboard_entries WHERE board = ? AND board_key = ? AND (score > ? OR (score = ? AND mae_ms < ?) OR (score = ? AND mae_ms = ? AND updated_at < ?))",
        )
        .bind(
          options.board,
          options.boardKey,
          me.score,
          me.score,
          me.mae_ms,
          me.score,
          me.mae_ms,
          me.updated_at,
        )
  const aheadRow = await aheadStmt.first<{ ahead: number }>()
  return { rank: Number(aheadRow?.ahead ?? 0) + 1, totalPlayers }
}

async function handleGet(url: URL, env: LeaderboardEnv): Promise<Response> {
  const rawBoard = url.searchParams.get("board") ?? ""
  const boardKey = url.searchParams.get("key") ?? ""
  const rawStrict = url.searchParams.get("strict") ?? "all"
  const token = url.searchParams.get("token") ?? ""

  if (!VALID_BOARDS.has(rawBoard)) {
    return jsonResponse({ error: "Invalid board parameter." }, 400)
  }
  const board = rawBoard as LeaderboardBoard
  if (!isValidBoardKey(board, boardKey)) {
    return jsonResponse({ error: "Invalid board key parameter." }, 400)
  }
  const strictFilter: StrictFilter = VALID_FILTERS.has(rawStrict)
    ? (rawStrict as StrictFilter)
    : "all"

  if (!env.DB) {
    return jsonResponse({ error: "D1 binding not configured." }, 503)
  }

  const listStmt =
    strictFilter === "all"
      ? env.DB.prepare(
          "SELECT player_token, player_name, score, accuracy, grade, mae_ms, strict_timing, meta_json, updated_at FROM leaderboard_entries WHERE board = ? AND board_key = ? ORDER BY score DESC, mae_ms ASC, updated_at ASC LIMIT ?",
        ).bind(board, boardKey, TOP_LIMIT)
      : env.DB.prepare(
          "SELECT player_token, player_name, score, accuracy, grade, mae_ms, strict_timing, meta_json, updated_at FROM leaderboard_entries WHERE board = ? AND board_key = ? AND strict_timing = ? ORDER BY score DESC, mae_ms ASC, updated_at ASC LIMIT ?",
        ).bind(board, boardKey, strictFilter === "strict" ? 1 : 0, TOP_LIMIT)

  const [{ results }, stats] = await Promise.all([
    listStmt.all<LeaderboardRow>(),
    computeRankAndTotal({ db: env.DB, board, boardKey, strictFilter, playerToken: token }),
  ])

  const entries: LeaderboardEntry[] = (results ?? []).map((row, idx) => ({
    rank: idx + 1,
    playerName: row.player_name,
    score: row.score,
    accuracy: row.accuracy,
    grade: row.grade as LeaderboardGrade,
    maeMs: row.mae_ms,
    strictTiming: row.strict_timing === 1,
    isCurrentPlayer: token !== "" && row.player_token === token,
    meta: parseMeta(row.meta_json),
    updatedAt: row.updated_at,
  }))

  return jsonResponse({
    source: "global",
    board,
    boardKey,
    entries,
    totalPlayers: stats.totalPlayers,
    playerRank: stats.rank,
  })
}

async function handlePost(request: Request, env: LeaderboardEnv): Promise<Response> {
  if (!env.DB) {
    return jsonResponse({ error: "D1 binding not configured." }, 503)
  }

  const bodyResult = await readBoundedBody(request)
  if (!bodyResult.ok) {
    return jsonResponse({ error: "Request payload too large." }, 413)
  }

  let rawJson: unknown
  try {
    rawJson = JSON.parse(bodyResult.text)
  } catch {
    return jsonResponse({ error: "Invalid JSON body." }, 400)
  }

  const validated = validateLeaderboardSubmission(rawJson)
  if (!validated.ok) {
    return jsonResponse({ error: validated.error }, validated.status)
  }
  const d = validated.data

  const recent = await env.DB.prepare(
    "SELECT updated_at FROM leaderboard_entries WHERE player_token = ? ORDER BY updated_at DESC LIMIT 1",
  )
    .bind(d.playerToken)
    .first<{ updated_at: string }>()
  if (recent?.updated_at) {
    const lastMs = Date.parse(recent.updated_at)
    if (Number.isFinite(lastMs) && Date.now() - lastMs < COOLDOWN_MS) {
      return jsonResponse({ error: "Please wait a few seconds before submitting again." }, 429)
    }
  }

  const strictInt = d.strictTiming ? 1 : 0
  const metaJson = JSON.stringify(d.meta)

  await env.DB.prepare(
    `INSERT INTO leaderboard_entries
      (board, board_key, player_token, player_name, score, accuracy, grade, mae_ms, strict_timing, meta_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(board, board_key, player_token, strict_timing) DO UPDATE SET
       player_name = excluded.player_name,
       score = CASE
         WHEN excluded.score > leaderboard_entries.score
           OR (excluded.score = leaderboard_entries.score AND excluded.mae_ms < leaderboard_entries.mae_ms)
         THEN excluded.score ELSE leaderboard_entries.score END,
       accuracy = CASE
         WHEN excluded.score > leaderboard_entries.score
           OR (excluded.score = leaderboard_entries.score AND excluded.mae_ms < leaderboard_entries.mae_ms)
         THEN excluded.accuracy ELSE leaderboard_entries.accuracy END,
       grade = CASE
         WHEN excluded.score > leaderboard_entries.score
           OR (excluded.score = leaderboard_entries.score AND excluded.mae_ms < leaderboard_entries.mae_ms)
         THEN excluded.grade ELSE leaderboard_entries.grade END,
       mae_ms = CASE
         WHEN excluded.score > leaderboard_entries.score
           OR (excluded.score = leaderboard_entries.score AND excluded.mae_ms < leaderboard_entries.mae_ms)
         THEN excluded.mae_ms ELSE leaderboard_entries.mae_ms END,
       meta_json = CASE
         WHEN excluded.score > leaderboard_entries.score
           OR (excluded.score = leaderboard_entries.score AND excluded.mae_ms < leaderboard_entries.mae_ms)
         THEN excluded.meta_json ELSE leaderboard_entries.meta_json END,
       updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`,
  )
    .bind(
      d.board,
      d.boardKey,
      d.playerToken,
      d.playerName,
      d.score,
      d.accuracy,
      d.grade,
      d.maeMs,
      strictInt,
      metaJson,
    )
    .run()

  const stats = await computeRankAndTotal({
    db: env.DB,
    board: d.board,
    boardKey: d.boardKey,
    strictFilter: "all",
    playerToken: d.playerToken,
  })

  console.log(
    JSON.stringify({
      event: "leaderboard_submit",
      board: d.board,
      boardKey: d.boardKey,
      strict: d.strictTiming,
      score: d.score,
      rank: stats.rank,
      totalPlayers: stats.totalPlayers,
    }),
  )

  return jsonResponse({
    ok: true,
    rank: stats.rank,
    totalPlayers: stats.totalPlayers,
  })
}

const worker = {
  async fetch(request: Request, env: LeaderboardEnv): Promise<Response> {
    const url = new URL(request.url)
    if (url.hostname === "www.glisso.org") {
      return Response.redirect(`https://glisso.org${url.pathname}${url.search}`, 301)
    }
    try {
      if (url.pathname === "/api/consent-region") {
        if (request.method !== "GET") {
          return jsonResponse({ error: "Method not allowed." }, 405)
        }
        const cfCountry = (request as CfRequest).cf?.country ?? null
        const requiresConsent = isConsentRequiredCountry(cfCountry)
        return new Response(JSON.stringify({ country: cfCountry, requiresConsent }), {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "private, no-store",
            Vary: "CF-IPCountry",
            "X-Content-Type-Options": "nosniff",
          },
        })
      }
      if (url.pathname === "/api/leaderboard/health" && request.method === "GET") {
        return jsonResponse({ ok: true, d1Bound: Boolean(env.DB) })
      }
      if (url.pathname === "/api/leaderboard") {
        if (request.method === "GET") {
          return await handleGet(url, env)
        }
        if (request.method === "POST") {
          return await handlePost(request, env)
        }
        return jsonResponse({ error: "Method not allowed." }, 405)
      }
      if (url.pathname === "/api/card") {
        if (request.method === "POST") {
          return await handleCreateCard(request, env)
        }
        if (request.method === "GET") {
          const id = url.searchParams.get("id") ?? ""
          return await handleGetCard(id, env)
        }
        return jsonResponse({ error: "Method not allowed." }, 405)
      }
      if (url.pathname.startsWith("/api/card/")) {
        if (request.method === "GET") {
          const id = url.pathname.slice("/api/card/".length)
          return await handleGetCard(id, env)
        }
        return jsonResponse({ error: "Method not allowed." }, 405)
      }
      return await env.ASSETS.fetch(request)
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected error"
      console.error(JSON.stringify({ event: "leaderboard_error", path: url.pathname, message }))
      return jsonResponse({ error: "Leaderboard service temporarily unavailable." }, 500)
    }
  },
}

export default worker
