"use client"

import { useEffect, useState } from "react"
import { fetchLeaderboard, submitLeaderboardScore } from "./leaderboardClient"
import {
  VALID_TEMPO_KEYS,
  sanitizeLeaderboardName,
  type LeaderboardBoard,
  type LeaderboardGrade,
  type LeaderboardResponse,
  type StrictFilter,
} from "./leaderboardLogic"
import { getPastUtcDates } from "./rhythmPatterns"
import { SONG_LIBRARY } from "./songLibrary"
import { trackGameEvent } from "./glissoAnalytics"

const BOARD_TABS: Array<{ id: LeaderboardBoard; label: string }> = [
  { id: "daily", label: "Daily Jam" },
  { id: "song", label: "Songs" },
  { id: "endless", label: "Endless" },
  { id: "tempo", label: "Tempo Test" },
]

function rankMedal(rank: number): string {
  if (rank === 1) return "🥇"
  if (rank === 2) return "🥈"
  if (rank === 3) return "🥉"
  return `#${rank}`
}

/** Global Cloudflare D1 leaderboard panel with automatic local preview fallback during dev. */
export function LeaderboardPanel(props: {
  todayUtc: string
  playerToken: string
  initialBoard: LeaderboardBoard
  initialKey: string
  onPlayBoard: (board: LeaderboardBoard, boardKey: string) => void
}) {
  const [board, setBoard] = useState<LeaderboardBoard>(props.initialBoard)
  const [dailyKey, setDailyKey] = useState<string>(
    props.initialBoard === "daily" && props.initialKey !== "UTC"
      ? props.initialKey
      : props.todayUtc !== "UTC"
        ? props.todayUtc
        : "2026-12-26",
  )
  const [songKey, setSongKey] = useState<string>(
    props.initialBoard === "song" ? props.initialKey : "ode-to-joy",
  )
  const [tempoKey, setTempoKey] = useState<string>(
    props.initialBoard === "tempo" && VALID_TEMPO_KEYS.includes(props.initialKey as "80" | "100" | "120")
      ? props.initialKey
      : "100",
  )
  const [strictFilter, setStrictFilter] = useState<StrictFilter>("all")
  const [refreshNonce, setRefreshNonce] = useState(0)
  const [loading, setLoading] = useState(true)
  const [data, setData] = useState<LeaderboardResponse | null>(null)

  const activeKey =
    board === "daily"
      ? dailyKey
      : board === "song"
        ? songKey
        : board === "tempo"
          ? tempoKey
          : "all"

  const utcDays = getPastUtcDates(
    7,
    props.todayUtc !== "UTC" ? new Date(`${props.todayUtc}T12:00:00.000Z`) : new Date(),
  )

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void fetchLeaderboard({
      board,
      boardKey: activeKey,
      strictFilter,
      playerToken: props.playerToken,
    }).then((res) => {
      if (cancelled) return
      setData(res)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [board, activeKey, strictFilter, props.playerToken, refreshNonce])

  return (
    <div className="my-auto flex flex-col gap-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold tracking-[0.2em] text-brand uppercase">
            Glisso Leaderboard
          </p>
          <h2 className="text-xl font-black text-white">Top 50 Rankings</h2>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
              data?.source === "global"
                ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                : "border-white/25 bg-slate-800/80 text-slate-300"
            }`}
          >
            {data?.source === "global" ? "Global D1 Live" : "Local Preview"}
          </span>
          <button
            type="button"
            onClick={() => setRefreshNonce((n) => n + 1)}
            className="rounded-none border border-white/15 bg-[#1B1E26] px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-brand hover:text-brand-text"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Board Type Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {BOARD_TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setBoard(item.id)}
              className={`rounded-none px-3 py-1 text-xs font-bold transition ${
                board === item.id
                  ? "bg-brand text-slate-950"
                  : "border border-white/15 bg-[#1B1E26] text-slate-300 hover:border-brand"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Strictness Filter */}
        <div className="flex items-center gap-1 rounded-none border border-white/15 bg-[#12141A]/75 p-0.5 text-[11px] font-semibold">
          {(["all", "standard", "strict"] as const).map((flt) => (
            <button
              key={flt}
              type="button"
              onClick={() => setStrictFilter(flt)}
              className={`rounded px-2 py-0.5 transition ${
                strictFilter === flt
                  ? "bg-[#FF6B6B]/20 text-[#FF6B6B]"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {flt === "all" ? "All" : flt === "standard" ? "Standard" : "Pro Strict"}
            </button>
          ))}
        </div>
      </div>

      {/* Context Selector (Daily date / Song / Tempo BPM) */}
      {board === "daily" && (
        <div className="flex flex-wrap items-center gap-1.5">
          {utcDays.map((day, idx) => (
            <button
              key={day}
              type="button"
              onClick={() => setDailyKey(day)}
              className={`rounded-none border px-2 py-1 font-mono text-[11px] font-semibold transition ${
                dailyKey === day
                  ? "border-[#FF6B6B] bg-[#FF6B6B]/15 text-[#FF6B6B]"
                  : "border-white/15 bg-[#1B1E26] text-slate-300 hover:border-slate-500"
              }`}
            >
              {idx === 0 ? `Today (${day.slice(5)})` : day.slice(5)}
            </button>
          ))}
        </div>
      )}

      {board === "song" && (
        <div className="flex flex-wrap items-center gap-1.5">
          {SONG_LIBRARY.map((song) => (
            <button
              key={song.id}
              type="button"
              onClick={() => setSongKey(song.id)}
              className={`rounded-none border px-2.5 py-1 text-[11px] font-semibold transition ${
                songKey === song.id
                  ? "border-[#FF6B6B] bg-[#FF6B6B]/15 text-[#FF6B6B]"
                  : "border-white/15 bg-[#1B1E26] text-slate-300 hover:border-slate-500"
              }`}
            >
              {song.emoji} {song.title}
            </button>
          ))}
        </div>
      )}

      {board === "tempo" && (
        <div className="flex flex-wrap items-center gap-1.5">
          {VALID_TEMPO_KEYS.map((bpm) => (
            <button
              key={bpm}
              type="button"
              onClick={() => setTempoKey(bpm)}
              className={`rounded-none border px-3 py-1 font-mono text-[11px] font-bold transition ${
                tempoKey === bpm
                  ? "border-[#FF6B6B] bg-[#FF6B6B]/15 text-[#FF6B6B]"
                  : "border-white/15 bg-[#1B1E26] text-slate-300 hover:border-slate-500"
              }`}
            >
              {bpm} BPM
            </button>
          ))}
        </div>
      )}

      {/* Your Rank Summary */}
      {data && data.playerRank !== null && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-none border border-[#FF6B6B]/40 bg-[#FF6B6B]/10 px-3.5 py-2 text-xs">
          <span className="font-semibold text-amber-100">
            Your Best Rank: <strong className="font-mono text-[#FF6B6B]">#{data.playerRank}</strong> of{" "}
            {data.totalPlayers}
          </span>
          <button
            type="button"
            onClick={() => props.onPlayBoard(board, activeKey)}
            className="font-bold text-[#FF6B6B] underline underline-offset-2 hover:text-white"
          >
            Beat Your Score →
          </button>
        </div>
      )}

      {/* Rankings Table */}
      <div className="overflow-hidden rounded-none border border-white/15 bg-[#12141A]/75">
        {loading ? (
          <p className="px-4 py-10 text-center text-sm text-slate-400">Loading rankings...</p>
        ) : !data || data.entries.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
            <p className="text-sm text-slate-300">
              No scores posted on this board yet — play a run and claim #1!
            </p>
            <button
              type="button"
              onClick={() => props.onPlayBoard(board, activeKey)}
              className="rounded-none bg-brand px-4 py-2 text-xs font-black text-slate-950 transition hover:bg-brand-hover"
            >
              Play This Board →
            </button>
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead className="sticky top-0 border-b border-white/15 bg-[#1B1E26] text-slate-300">
                <tr>
                  <th className="w-12 px-3 py-2 font-bold">#</th>
                  <th className="px-3 py-2 font-bold">Player</th>
                  <th className="px-3 py-2 text-right font-bold">
                    {board === "tempo" ? "Clock Score" : "Score"}
                  </th>
                  <th className="px-3 py-2 text-right font-bold">
                    {board === "endless" ? "Round" : "Acc / Grade"}
                  </th>
                  <th className="px-3 py-2 text-right font-bold">Error / Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {data.entries.map((entry) => (
                  <tr
                    key={`${entry.rank}-${entry.playerName}-${entry.strictTiming}`}
                    className={
                      entry.isCurrentPlayer
                        ? "bg-[#FF6B6B]/10 text-white"
                        : "text-slate-200 hover:bg-slate-800/40"
                    }
                  >
                    <td className="px-3 py-2 font-mono font-bold">
                      {rankMedal(entry.rank)}
                    </td>
                    <td className="px-3 py-2 font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <span>{entry.playerName}</span>
                        {entry.isCurrentPlayer && (
                          <span className="rounded bg-[#FF6B6B]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FF6B6B]">
                            YOU
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-bold text-white">
                      {entry.score.toLocaleString()}
                    </td>
                    <td className="px-3 py-2 text-right font-mono">
                      {board === "endless" ? (
                        <span className="text-emerald-300">
                          R{entry.meta.round ?? "—"}
                        </span>
                      ) : (
                        <span>
                          {entry.accuracy}%{" "}
                          <span className="font-bold text-[#FF6B6B]">{entry.grade}</span>
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[11px] text-slate-300">
                      <span>±{entry.maeMs}ms</span>
                      {entry.strictTiming && (
                        <span className="ml-1.5 rounded border border-rose-400/40 bg-rose-500/15 px-1 py-0.5 text-[9px] font-bold text-rose-200">
                          PRO
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-center text-[11px] text-slate-500">
        {data?.source === "global"
          ? `Showing top ${data.entries.length} of ${data.totalPlayers} verified players worldwide · Powered by Cloudflare D1.`
          : "Local preview mode: scores save in your browser until Cloudflare D1 is bound on deploy."}
      </p>
    </div>
  )
}

/** Compact opt-in score submission bar rendered on run completion screens. */
export function LeaderboardSubmitBar(props: {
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
  onSavePlayerName: (name: string) => void
  onOpenLeaderboard: (board: LeaderboardBoard, boardKey: string) => void
}) {
  const [nameInput, setNameInput] = useState(props.playerName)
  const [editingName, setEditingName] = useState(
    () => sanitizeLeaderboardName(props.playerName).length < 2,
  )
  const [submitting, setSubmitting] = useState(false)
  const [status, setStatus] = useState<{
    kind: "idle" | "ok" | "error"
    message: string
  }>({ kind: "idle", message: "" })

  useEffect(() => {
    setStatus({ kind: "idle", message: "" })
  }, [props.board, props.boardKey, props.score])

  const cleanSavedName = sanitizeLeaderboardName(nameInput)

  const handleSubmit = async () => {
    const clean = sanitizeLeaderboardName(nameInput)
    if (clean.length < 2) {
      setEditingName(true)
      setStatus({ kind: "error", message: "Enter a nickname (2–16 chars)." })
      return
    }
    setSubmitting(true)
    setStatus({ kind: "idle", message: "" })
    props.onSavePlayerName(clean)
    const res = await submitLeaderboardScore({
      board: props.board,
      boardKey: props.boardKey,
      playerToken: props.playerToken,
      playerName: clean,
      score: props.score,
      accuracy: props.accuracy,
      grade: props.grade,
      maeMs: props.maeMs,
      strictTiming: props.strictTiming,
      deltas: props.deltas,
      strayTaps: props.strayTaps,
      meta: props.meta,
    })
    setSubmitting(false)
    if (res.ok) {
      setEditingName(false)
      trackGameEvent("leaderboard_submit", {
        board: props.board,
        board_key: props.boardKey,
        source: res.source,
        strict_timing: props.strictTiming,
        grade: props.grade,
        score: props.score,
      })
      const rankText = res.rank ? `#${res.rank} of ${res.totalPlayers}` : "saved"
      const scope = res.source === "global" ? "Global" : "Local preview"
      setStatus({ kind: "ok", message: `${scope}: Ranked ${rankText}!` })
    } else {
      setStatus({ kind: "error", message: res.error ?? "Submission failed." })
    }
  }

  return (
    <div className="mx-auto flex w-full flex-col gap-1.5 rounded-none border border-white/15 bg-[#1B1E26] px-2.5 py-2">
      {!editingName && cleanSavedName.length >= 2 ? (
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={submitting || !props.playerToken}
            onClick={() => void handleSubmit()}
            className="min-h-9 flex-1 truncate rounded-none border border-[#FF6B6B]/60 bg-[#FF6B6B]/15 px-3 py-1.5 text-[11px] font-bold tracking-[0.06em] text-[#FF6B6B] uppercase transition hover:bg-[#FF6B6B] hover:text-[#12141A] disabled:opacity-50"
          >
            {submitting ? "Posting..." : `🏆 Post Score as ${cleanSavedName}`}
          </button>
          <button
            type="button"
            onClick={() => setEditingName(true)}
            className="min-h-9 shrink-0 rounded-none border border-white/15 px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-300 transition hover:border-white/40 hover:text-white"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => props.onOpenLeaderboard(props.board, props.boardKey)}
            className="min-h-9 shrink-0 rounded-none border border-white/20 px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-200 transition hover:border-brand hover:text-brand-text"
          >
            Ranks →
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            maxLength={16}
            value={nameInput}
            onChange={(event) => setNameInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault()
                void handleSubmit()
              }
            }}
            placeholder="Nickname for Top 50"
            aria-label="Leaderboard nickname"
            className="min-h-9 min-w-0 flex-1 rounded-none border border-white/15 bg-[#12141A] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-brand focus:outline-none"
          />
          <button
            type="button"
            disabled={submitting || !props.playerToken}
            onClick={() => void handleSubmit()}
            className="min-h-9 shrink-0 rounded-none bg-brand px-3 py-1.5 text-[11px] font-bold text-slate-950 uppercase transition hover:bg-brand-hover disabled:opacity-50"
          >
            {submitting ? "Posting..." : "🏆 Post Score"}
          </button>
          <button
            type="button"
            onClick={() => props.onOpenLeaderboard(props.board, props.boardKey)}
            className="min-h-9 shrink-0 rounded-none border border-white/20 px-2.5 py-1.5 text-[10.5px] font-semibold text-slate-200 transition hover:border-brand hover:text-brand-text"
          >
            Ranks →
          </button>
        </div>
      )}
      {status.kind !== "idle" && (
        <p
          className={`text-center text-[11px] font-semibold ${
            status.kind === "ok" ? "text-emerald-300" : "text-rose-300"
          }`}
        >
          {status.message}
        </p>
      )}
    </div>
  )
}
