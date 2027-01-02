"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { GlissoRhythmGame } from "@/components/game/glisso/GlissoRhythmGame"

export const playableGameKeys = [
  "glisso-rhythm",
  "glisso-tempo",
  "glisso-trainer",
  "glisso-ear-training",
  "qb-read-demo",
  "clicker-demo",
] as const
export type PlayableGameKey = (typeof playableGameKeys)[number]

type ReceiverId = 0 | 1 | 2
type PlayOutcome = "td" | "complete" | "incomplete" | "int" | "sack"

type PlayScenario = {
  id: number
  situation: string
  coverage: string
  routes: [string, string, string]
  correct: ReceiverId
  safe: ReceiverId
  explanation: string
  defenders: Array<{ x: number; y: number; label: string }>
}

const PLAY_LIBRARY: Omit<PlayScenario, "id">[] = [
  {
    situation: "1st & 10 · Own 35",
    coverage: "Cover 0 Blitz",
    routes: ["Slant (Quick)", "Deep Post", "Flat Swing"],
    correct: 0,
    safe: 2,
    explanation: "Blitz leaves the inside slant wide open before pressure hits.",
    defenders: [
      { x: 35, y: 54, label: "LB" },
      { x: 50, y: 56, label: "LB" },
      { x: 65, y: 54, label: "LB" },
      { x: 18, y: 40, label: "CB" },
      { x: 82, y: 40, label: "CB" },
    ],
  },
  {
    situation: "3rd & 7 · Midfield",
    coverage: "Cover 2 Zone",
    routes: ["Flat Out", "Middle Post", "Corner Curl"],
    correct: 1,
    safe: 2,
    explanation: "Split safeties open a huge seam down the middle post.",
    defenders: [
      { x: 25, y: 20, label: "S" },
      { x: 75, y: 20, label: "S" },
      { x: 20, y: 44, label: "CB" },
      { x: 80, y: 44, label: "CB" },
      { x: 50, y: 48, label: "MLB" },
    ],
  },
  {
    situation: "2nd & 5 · Opp 42",
    coverage: "Cover 3 Sky",
    routes: ["Quick Out", "Seam Streak", "RB Flat"],
    correct: 2,
    safe: 0,
    explanation: "Deep thirds bail early — take the easy space in the flat.",
    defenders: [
      { x: 18, y: 22, label: "CB" },
      { x: 50, y: 18, label: "FS" },
      { x: 82, y: 22, label: "CB" },
      { x: 40, y: 46, label: "LB" },
      { x: 60, y: 46, label: "LB" },
    ],
  },
  {
    situation: "4th & 2 · Opp 18",
    coverage: "Man Press",
    routes: ["Inside Slant", "Fade Go", "Backside Curl"],
    correct: 0,
    safe: 2,
    explanation: "High-percentage slant beats tight outside leverage on 4th down.",
    defenders: [
      { x: 20, y: 48, label: "CB" },
      { x: 52, y: 34, label: "FS" },
      { x: 80, y: 48, label: "CB" },
      { x: 38, y: 52, label: "LB" },
      { x: 64, y: 52, label: "LB" },
    ],
  },
  {
    situation: "3rd & 12 · Opp 38",
    coverage: "Quarters (Cover 4)",
    routes: ["Checkdown Flat", "Deep Post", "Intermediate Dig"],
    correct: 2,
    safe: 0,
    explanation: "Four deep defenders protect the go routes, leaving the dig window.",
    defenders: [
      { x: 16, y: 22, label: "CB" },
      { x: 38, y: 22, label: "S" },
      { x: 62, y: 22, label: "S" },
      { x: 84, y: 22, label: "CB" },
      { x: 50, y: 50, label: "LB" },
    ],
  },
  {
    situation: "1st & Goal · Opp 8",
    coverage: "Goal-Line Zone",
    routes: ["Quick Fade", "Pivot In", "RB Swing"],
    correct: 1,
    safe: 2,
    explanation: "Underneath linebackers bite outside — the pivot breaks wide open.",
    defenders: [
      { x: 24, y: 30, label: "CB" },
      { x: 42, y: 44, label: "LB" },
      { x: 58, y: 44, label: "LB" },
      { x: 76, y: 30, label: "CB" },
      { x: 50, y: 20, label: "FS" },
    ],
  },
  {
    situation: "2nd & 8 · Own 48",
    coverage: "Tampa 2",
    routes: ["Deep Hole Go", "Quick Hitch", "Corner Seam"],
    correct: 2,
    safe: 1,
    explanation: "MLB carries the middle vertical — hit the corner seam window.",
    defenders: [
      { x: 24, y: 20, label: "S" },
      { x: 76, y: 20, label: "S" },
      { x: 50, y: 34, label: "MLB" },
      { x: 18, y: 48, label: "CB" },
      { x: 82, y: 48, label: "CB" },
    ],
  },
]

const RECEIVER_COORDS: ReadonlyArray<{ x: number; y: number; path: string }> = [
  { x: 28, y: 32, path: "M 18 60 L 18 46 L 28 32" },
  { x: 50, y: 24, path: "M 50 60 L 50 38 L 50 24" },
  { x: 78, y: 38, path: "M 82 60 L 82 48 L 78 38" },
]

function hashString(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function pickScenarios(seed: number, count: number): PlayScenario[] {
  const pool = [...PLAY_LIBRARY]
  let state = seed || 1337
  const nextRand = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1))
    const a = pool[i]
    const b = pool[j]
    if (a !== undefined && b !== undefined) {
      pool[i] = b
      pool[j] = a
    }
  }
  return pool.slice(0, count).map((item, idx) => ({ ...item, id: idx + 1 }))
}

function computePasserRating(outcomes: PlayOutcome[]): number {
  const att = outcomes.length
  if (att === 0) return 0
  const comp = outcomes.filter((o) => o === "td" || o === "complete").length
  const td = outcomes.filter((o) => o === "td").length
  const ints = outcomes.filter((o) => o === "int").length
  const yds = outcomes.reduce((sum, o) => {
    if (o === "td") return sum + 28
    if (o === "complete") return sum + 11
    if (o === "sack") return sum - 5
    return sum
  }, 0)
  const clamp = (v: number) => Math.max(0, Math.min(2.375, v))
  const a = clamp((comp / att - 0.3) * 5)
  const b = clamp((yds / att - 3) * 0.25)
  const c = clamp((td / att) * 20)
  const d = clamp(2.375 - (ints / att) * 25)
  return Number((((a + b + c + d) / 6) * 100).toFixed(1))
}

const OUTCOME_LABEL: Record<PlayOutcome, { text: string; emoji: string; tone: string }> = {
  td: { text: "TOUCHDOWN!", emoji: "🟩", tone: "text-emerald-300" },
  complete: { text: "COMPLETION", emoji: "🟨", tone: "text-amber-300" },
  incomplete: { text: "INCOMPLETE", emoji: "⬜", tone: "text-slate-300" },
  int: { text: "INTERCEPTED", emoji: "🟥", tone: "text-rose-400" },
  sack: { text: "SACKED!", emoji: "⬛", tone: "text-rose-300" },
}

const POCKET_SECONDS = 4.5

function QbReadDemoGame() {
  const [mode, setMode] = useState<"daily" | "practice">("daily")
  const [roundSeed, setRoundSeed] = useState(20261224)
  const [dateLabel, setDateLabel] = useState("Daily")
  const [playIndex, setPlayIndex] = useState(0)
  const [phase, setPhase] = useState<"ready" | "active" | "result" | "summary">("ready")
  const [timeLeft, setTimeLeft] = useState(POCKET_SECONDS)
  const [outcomes, setOutcomes] = useState<PlayOutcome[]>([])
  const [lastOutcome, setLastOutcome] = useState<PlayOutcome | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10)
    setDateLabel(today)
    setRoundSeed(hashString(`qb-read-${today}`))
  }, [])

  const scenarios = useMemo(() => pickScenarios(roundSeed, 5), [roundSeed])
  const current = scenarios[playIndex] ?? scenarios[0]

  const resolvePlay = useCallback(
    (choice: ReceiverId | null) => {
      if (phase !== "active" || !current) return
      let outcome: PlayOutcome = "sack"
      if (choice === current.correct) outcome = "td"
      else if (choice === current.safe) outcome = "complete"
      else if (choice !== null) outcome = "int"
      setLastOutcome(outcome)
      setOutcomes((prev) => [...prev, outcome])
      setPhase("result")
    },
    [current, phase],
  )

  useEffect(() => {
    if (phase !== "active") return
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Number((prev - 0.1).toFixed(1))
        if (next <= 0) {
          window.clearInterval(timer)
          return 0
        }
        return next
      })
    }, 100)
    return () => window.clearInterval(timer)
  }, [phase])

  useEffect(() => {
    if (phase === "active" && timeLeft <= 0) {
      resolvePlay(null)
    }
  }, [phase, timeLeft, resolvePlay])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (phase === "active") {
        if (event.key === "1") resolvePlay(0)
        if (event.key === "2") resolvePlay(1)
        if (event.key === "3") resolvePlay(2)
      } else if (phase === "result" && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault()
        if (playIndex + 1 >= scenarios.length) setPhase("summary")
        else {
          setPlayIndex((p) => p + 1)
          setTimeLeft(POCKET_SECONDS)
          setLastOutcome(null)
          setPhase("active")
        }
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [phase, playIndex, resolvePlay, scenarios.length])

  const startDrive = (targetMode: "daily" | "practice") => {
    setMode(targetMode)
    if (targetMode === "practice") {
      setRoundSeed(Math.floor(Math.random() * 1_000_000) + 1)
    } else {
      setRoundSeed(hashString(`qb-read-${dateLabel}`))
    }
    setPlayIndex(0)
    setOutcomes([])
    setLastOutcome(null)
    setTimeLeft(POCKET_SECONDS)
    setCopied(false)
    setPhase("active")
  }

  const nextPlay = () => {
    if (playIndex + 1 >= scenarios.length) {
      setPhase("summary")
      return
    }
    setPlayIndex((p) => p + 1)
    setTimeLeft(POCKET_SECONDS)
    setLastOutcome(null)
    setPhase("active")
  }

  const rating = computePasserRating(outcomes)
  const shareText = `QB Read Challenge (${mode === "daily" ? dateLabel : "Practice"})\n${outcomes
    .map((o) => OUTCOME_LABEL[o].emoji)
    .join("")}  Passer Rating: ${rating} / 158.3`

  const handleCopyScore = async () => {
    try {
      await navigator.clipboard.writeText(shareText)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="flex h-full w-full flex-col justify-between bg-slate-950 p-4 text-white sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2 text-xs font-semibold sm:text-sm">
          <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-300">
            {mode === "daily" ? `DAILY ${dateLabel}` : "PRACTICE MODE"}
          </span>
          <span className="text-slate-300">
            Snap {Math.min(playIndex + 1, scenarios.length)} / {scenarios.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => startDrive("daily")}
            className={`rounded px-2.5 py-1 text-xs font-semibold transition ${
              mode === "daily"
                ? "bg-brand text-slate-950"
                : "border border-slate-700 text-slate-200 hover:border-brand"
            }`}
          >
            Daily 5
          </button>
          <button
            type="button"
            onClick={() => startDrive("practice")}
            className={`rounded px-2.5 py-1 text-xs font-semibold transition ${
              mode === "practice"
                ? "bg-brand text-slate-950"
                : "border border-slate-700 text-slate-200 hover:border-brand"
            }`}
          >
            Unlimited
          </button>
        </div>
      </div>

      {phase === "ready" && (
        <div className="my-auto flex flex-col items-center gap-4 py-8 text-center">
          <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">
            Browser Football Read Game
          </p>
          <h2 className="text-3xl font-bold text-white sm:text-4xl">Read the Defense. Hit the Open Man.</h2>
          <p className="max-w-lg text-sm text-slate-300">
            Play 5 snaps against real coverage shells before the pocket collapses. Click a receiver or press{" "}
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-white">1</kbd>{" "}
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-white">2</kbd>{" "}
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-white">3</kbd> to throw.
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => startDrive("daily")}
              className="rounded-lg bg-brand px-6 py-3 font-bold text-slate-950 transition hover:bg-brand-hover"
            >
              Start Daily Drive
            </button>
            <button
              type="button"
              onClick={() => startDrive("practice")}
              className="rounded-lg border border-slate-600 px-5 py-3 font-semibold text-white transition hover:border-brand"
            >
              Unlimited Practice
            </button>
          </div>
        </div>
      )}

      {(phase === "active" || phase === "result") && current && (
        <div className="my-2 flex flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div>
              <span className="font-semibold text-white">{current.situation}</span>
              <span className="mx-2 text-slate-500">|</span>
              <span className="font-semibold text-amber-300">Shell: {current.coverage}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-slate-400">Pocket:</span>
              <span
                className={`font-mono font-bold ${
                  timeLeft <= 1.5 ? "text-rose-400" : "text-emerald-300"
                }`}
              >
                {timeLeft.toFixed(1)}s
              </span>
            </div>
          </div>

          <div className="relative min-h-[190px] flex-1 overflow-hidden rounded-xl border border-emerald-700/60 bg-emerald-950/80">
            <svg
              viewBox="0 0 100 72"
              className="h-full w-full"
              role="img"
              aria-label={`Football play diagram showing ${current.coverage}`}
            >
              {[15, 30, 45, 60].map((y) => (
                <line key={y} x1="0" y1={y} x2="100" y2={y} stroke="rgba(255,255,255,0.18)" strokeWidth="0.5" />
              ))}
              <line x1="0" y1="60" x2="100" y2="60" stroke="rgba(56,189,248,0.65)" strokeWidth="0.8" />
              {RECEIVER_COORDS.map((rc, idx) => (
                <g key={rc.path}>
                  <path
                    d={rc.path}
                    fill="none"
                    stroke={
                      phase === "result" && idx === current.correct
                        ? "#4ade80"
                        : "rgba(251,191,36,0.75)"
                    }
                    strokeWidth="1"
                    strokeDasharray="2 1.5"
                  />
                  <circle
                    cx={rc.x}
                    cy={rc.y}
                    r="3.2"
                    fill={
                      phase === "result" && idx === current.correct
                        ? "#22c55e"
                        : phase === "result" && idx === current.safe
                          ? "#f59e0b"
                          : "#38bdf8"
                    }
                  />
                  <text
                    x={rc.x}
                    y={rc.y + 1.2}
                    textAnchor="middle"
                    fontSize="3.2"
                    fontWeight="bold"
                    fill="#020617"
                  >
                    {idx + 1}
                  </text>
                </g>
              ))}
              {current.defenders.map((def, idx) => (
                <g key={`${def.label}-${idx}`}>
                  <circle cx={def.x} cy={def.y} r="3" fill="#f43f5e" />
                  <text x={def.x} y={def.y + 1.1} textAnchor="middle" fontSize="2.2" fill="#fff" fontWeight="bold">
                    {def.label}
                  </text>
                </g>
              ))}
              <circle cx="50" cy="66" r="3.2" fill="#f8fafc" />
              <text x="50" y="67.1" textAnchor="middle" fontSize="2.5" fontWeight="bold" fill="#0f172a">
                QB
              </text>
            </svg>
          </div>

          {phase === "active" ? (
            <div className="grid gap-2 sm:grid-cols-3">
              {current.routes.map((route, idx) => (
                <button
                  key={route}
                  type="button"
                  onClick={() => resolvePlay(idx as ReceiverId)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-left text-sm transition hover:border-brand hover:bg-slate-800"
                >
                  <span className="mr-2 inline-block rounded bg-brand/20 px-1.5 py-0.5 font-mono text-xs font-bold text-brand">
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-white">{route}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-700 bg-slate-900/90 px-4 py-3">
              <div>
                <p className={`text-base font-bold ${lastOutcome ? OUTCOME_LABEL[lastOutcome].tone : ""}`}>
                  {lastOutcome ? `${OUTCOME_LABEL[lastOutcome].emoji} ${OUTCOME_LABEL[lastOutcome].text}` : ""}
                </p>
                <p className="mt-0.5 text-xs text-slate-300">
                  Best read: #{current.correct + 1} ({current.routes[current.correct]}). {current.explanation}
                </p>
              </div>
              <button
                type="button"
                onClick={nextPlay}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-brand-hover"
              >
                {playIndex + 1 >= scenarios.length ? "See Rating" : "Next Snap"}
              </button>
            </div>
          )}
        </div>
      )}

      {phase === "summary" && (
        <div className="my-auto flex flex-col items-center gap-4 py-6 text-center">
          <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Drive Complete</p>
          <p className="text-4xl font-black text-white sm:text-5xl">{rating}</p>
          <p className="text-sm text-slate-300">NFL Passer Rating (Max 158.3)</p>
          <p className="text-2xl tracking-widest">
            {outcomes.map((o) => OUTCOME_LABEL[o].emoji).join(" ")}
          </p>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={handleCopyScore}
              className="rounded-lg bg-brand px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-brand-hover"
            >
              {copied ? "Score Copied!" : "Share Scorecard"}
            </button>
            <button
              type="button"
              onClick={() => startDrive("practice")}
              className="rounded-lg border border-slate-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:border-brand"
            >
              Play Unlimited Mode
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between border-t border-slate-800 pt-2 text-xs text-slate-400">
        <span>Progress: {outcomes.map((o) => OUTCOME_LABEL[o].emoji).join("") || "—"}</span>
        <span>Live Rating: {outcomes.length > 0 ? rating : "—"}</span>
      </div>
    </div>
  )
}

function ClickerDemoGame() {
  const [score, setScore] = useState(0)
  const [perClick, setPerClick] = useState(1)
  const [perSec, setPerSec] = useState(0)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("mini_game_clicker_save")
      if (saved) {
        const parsed = JSON.parse(saved) as { score?: number; perClick?: number; perSec?: number }
        if (typeof parsed.score === "number") setScore(parsed.score)
        if (typeof parsed.perClick === "number") setPerClick(parsed.perClick)
        if (typeof parsed.perSec === "number") setPerSec(parsed.perSec)
      }
    } catch {
      // Ignore storage access errors in restricted contexts.
    }
  }, [])

  useEffect(() => {
    try {
      window.localStorage.setItem("mini_game_clicker_save", JSON.stringify({ score, perClick, perSec }))
    } catch {
      // Ignore storage access errors.
    }
  }, [score, perClick, perSec])

  useEffect(() => {
    if (perSec <= 0) return
    const timer = window.setInterval(() => setScore((prev) => prev + perSec), 1000)
    return () => window.clearInterval(timer)
  }, [perSec])

  const clickCost = perClick * 15
  const autoCost = (perSec + 1) * 25

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-5 bg-slate-950 p-6 text-center text-white">
      <div>
        <p className="text-xs font-semibold tracking-[0.2em] text-brand uppercase">Incremental Starter</p>
        <p className="mt-2 font-mono text-5xl font-black text-white">{score}</p>
        <p className="mt-1 text-xs text-slate-400">
          +{perClick} per click · +{perSec} per sec
        </p>
      </div>
      <button
        type="button"
        onClick={() => setScore((s) => s + perClick)}
        className="h-28 w-28 rounded-full bg-brand text-lg font-black text-slate-950 shadow-lg transition hover:scale-105 hover:bg-brand-hover active:scale-95"
      >
        TAP
      </button>
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          disabled={score < clickCost}
          onClick={() => {
            setScore((s) => s - clickCost)
            setPerClick((c) => c + 1)
          }}
          className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:border-brand disabled:opacity-40"
        >
          +1 Click Power ({clickCost})
        </button>
        <button
          type="button"
          disabled={score < autoCost}
          onClick={() => {
            setScore((s) => s - autoCost)
            setPerSec((a) => a + 1)
          }}
          className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:border-brand disabled:opacity-40"
        >
          +1 Auto / Sec ({autoCost})
        </button>
      </div>
    </div>
  )
}

export function PlayableGameCanvas(props: { componentKey?: string; resetNonce?: number }) {
  if (props.componentKey === "glisso-rhythm") {
    return <GlissoRhythmGame resetNonce={props.resetNonce} />
  }
  if (props.componentKey === "glisso-tempo") {
    return <GlissoRhythmGame initialTab="tempo" resetNonce={props.resetNonce} />
  }
  if (props.componentKey === "glisso-trainer") {
    return (
      <GlissoRhythmGame
        initialMode="practice"
        initialShowPracticeOptions
        resetNonce={props.resetNonce}
      />
    )
  }
  if (props.componentKey === "glisso-ear-training") {
    return <GlissoRhythmGame initialMode="echo" resetNonce={props.resetNonce} />
  }
  if (props.componentKey === "clicker-demo") {
    return <ClickerDemoGame key={props.resetNonce} />
  }
  return <QbReadDemoGame key={props.resetNonce} />
}
