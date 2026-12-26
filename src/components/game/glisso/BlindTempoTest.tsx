"use client"

import { useEffect, useRef, useState } from "react"
import { notifyGameAudioStart } from "./GlissoRadioPlayer"
import { LeaderboardSubmitBar } from "./LeaderboardPanel"
import type { LeaderboardBoard } from "./leaderboardLogic"
import { RhythmAudioEngine } from "./rhythmAudio"
import {
  computeTempoTestResult,
  formatSignedMs,
  formatTempoTestShareText,
  gradeFromAccuracy,
  type TempoTestResult,
  type TempoTestSample,
} from "./rhythmTypes"
import {
  copyCanvasImage,
  downloadCanvasPng,
  renderTempoTestPosterCanvas,
} from "./shareCardCanvas"

type BlindTempoTestProps = {
  audioOffsetMs: number
  muted: boolean
  bestScore: number
  bestMae: number | null
  playerName: string
  playerToken: string
  strictTiming: boolean
  onSavePlayerName: (name: string) => void
  onOpenLeaderboard: (board: LeaderboardBoard, boardKey: string) => void
  onComplete: (result: TempoTestResult) => void
}

const BPM_PRESETS = [80, 100, 120] as const
const GUIDED_BEATS = 8
const BLIND_BEATS = 8
const TOTAL_BEATS = GUIDED_BEATS + BLIND_BEATS

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Ignore clipboard rejection.
  }
  return false
}

/** Viral 30-second "Rushing or Dragging?" Human Metronome test: 8 guided clicks, then 8 silent blind beats. */
export function BlindTempoTest(props: BlindTempoTestProps) {
  const [bpm, setBpm] = useState<number>(100)
  const [phase, setPhase] = useState<"ready" | "running" | "done">("ready")
  const [currentBeat, setCurrentBeat] = useState<number>(0)
  const [padFlash, setPadFlash] = useState(false)
  const [lastDelta, setLastDelta] = useState<number | null>(null)
  const [blindCount, setBlindCount] = useState(0)
  const [result, setResult] = useState<TempoTestResult | null>(null)
  const [copiedMode, setCopiedMode] = useState<"none" | "text" | "img">("none")

  const engineRef = useRef<RhythmAudioEngine | null>(null)
  const startSecRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const phaseRef = useRef<"ready" | "running" | "done">("ready")
  const samplesRef = useRef<Map<number, number>>(new Map())
  const bpmRef = useRef(bpm)
  const offsetRef = useRef(props.audioOffsetMs)

  phaseRef.current = phase
  bpmRef.current = bpm
  offsetRef.current = props.audioOffsetMs

  useEffect(() => {
    engineRef.current = new RhythmAudioEngine()
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
      engineRef.current?.dispose()
      engineRef.current = null
    }
  }, [])

  const stopRun = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    engineRef.current?.stopScheduled()
  }

  const finalizeRun = (targetBpm: number) => {
    stopRun()
    const samples: TempoTestSample[] = Array.from({ length: BLIND_BEATS }, (_, idx) => ({
      beatIndex: idx,
      deltaMs: samplesRef.current.get(idx) ?? null,
    }))
    const computed = computeTempoTestResult({ bpm: targetBpm, samples })
    setResult(computed)
    setPhase("done")
    props.onComplete(computed)
    engineRef.current?.playFinishChime()
  }

  const startTest = async () => {
    notifyGameAudioStart()
    stopRun()
    const engine = engineRef.current ?? new RhythmAudioEngine()
    engineRef.current = engine
    engine.setMuted(props.muted)
    samplesRef.current = new Map()
    setBlindCount(0)
    setLastDelta(null)
    setResult(null)
    setCopiedMode("none")
    setCurrentBeat(0)

    await engine.ensureUnlocked()
    const startSec = engine.scheduleTempoBlindTest({ bpm, guidedBeats: GUIDED_BEATS })
    startSecRef.current = startSec
    setPhase("running")

    const secPerBeat = 60 / bpm
    const tick = () => {
      const elapsed = engine.nowSeconds() - startSecRef.current
      const beatIdx = Math.floor(elapsed / secPerBeat) + 1
      if (elapsed >= 0 && beatIdx <= TOTAL_BEATS) {
        setCurrentBeat(beatIdx)
      }
      if (elapsed > TOTAL_BEATS * secPerBeat + 0.32) {
        finalizeRun(bpmRef.current)
        return
      }
      rafRef.current = window.requestAnimationFrame(tick)
    }
    rafRef.current = window.requestAnimationFrame(tick)
  }

  const handleTap = () => {
    if (phaseRef.current !== "running" || !engineRef.current) return
    setPadFlash(true)
    window.setTimeout(() => setPadFlash(false), 85)

    const secPerBeat = 60 / bpmRef.current
    const elapsed =
      engineRef.current.nowSeconds() - startSecRef.current - offsetRef.current / 1000
    const beatFloat = elapsed / secPerBeat
    const nearestBeat = Math.round(beatFloat)

    if (nearestBeat >= GUIDED_BEATS && nearestBeat < TOTAL_BEATS) {
      const blindIdx = nearestBeat - GUIDED_BEATS
      if (!samplesRef.current.has(blindIdx)) {
        const deltaMs = Math.round((elapsed - nearestBeat * secPerBeat) * 1000)
        if (Math.abs(deltaMs) <= 280) {
          samplesRef.current.set(blindIdx, deltaMs)
          setLastDelta(deltaMs)
          setBlindCount(samplesRef.current.size)
        }
      }
    }
  }

  useEffect(() => {
    const isEditableTarget = (target: EventTarget | null) =>
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLElement && target.isContentEditable)
    const isSpaceKey = (event: KeyboardEvent) =>
      event.code === "Space" || event.key === " " || event.key === "Spacebar"

    const onKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return
      if (phaseRef.current === "running" && (isSpaceKey(event) || event.key === "Enter" || event.code === "Enter")) {
        event.preventDefault()
        if (!event.repeat) handleTap()
      }
    }
    const onKeyPress = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return
      if (phaseRef.current === "running" && isSpaceKey(event)) {
        event.preventDefault()
      }
    }
    window.addEventListener("keydown", onKeyDown, { capture: true })
    window.addEventListener("keypress", onKeyPress, { capture: true })
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true })
      window.removeEventListener("keypress", onKeyPress, { capture: true })
    }
  })

  const isBlindPhase = currentBeat > GUIDED_BEATS

  const handleShareText = async () => {
    if (!result) return
    const ok = await copyText(formatTempoTestShareText(result))
    if (ok) {
      setCopiedMode("text")
      window.setTimeout(() => setCopiedMode("none"), 2200)
    }
  }

  const handleSharePng = async (downloadOnly: boolean) => {
    if (!result) return
    const canvas = renderTempoTestPosterCanvas(result)
    const filename = `glisso-tempo-test-${result.bpm}bpm.png`
    if (downloadOnly) {
      downloadCanvasPng(canvas, filename)
      return
    }
    const status = await copyCanvasImage(canvas, filename)
    setCopiedMode(status === "copied" ? "img" : "none")
    if (status === "copied") window.setTimeout(() => setCopiedMode("none"), 2200)
  }

  return (
    <div className="my-auto flex flex-col items-center gap-4 py-2 text-center">
      <div className="space-y-1">
        <p className="text-[11px] font-bold tracking-[0.22em] text-brand uppercase">
          30-Second Internal Clock Test · Zero Music Reading
        </p>
        <h2 className="text-2xl font-black text-white sm:text-3xl">
          Were You Rushing or Dragging?
        </h2>
        <p className="mx-auto max-w-xl text-xs text-slate-300 sm:text-sm">
          Lock in for <strong>8 guided clicks</strong>, then hold the tempo in total silence for{" "}
          <strong>8 blind beats</strong>. Challenge your band to beat your precision score.
        </p>
      </div>

      {phase === "ready" && (
        <div className="flex w-full max-w-lg flex-col items-center gap-4 rounded-none border border-white/15 bg-[#1B1E26] p-5">
          <div className="flex items-center gap-2">
            {BPM_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setBpm(preset)}
                className={`rounded-none px-4 py-2 font-mono text-sm font-bold transition ${
                  bpm === preset
                    ? "bg-[#FF6B6B] text-slate-950"
                    : "border border-white/15 text-slate-200 hover:border-[#FF6B6B]"
                }`}
              >
                {preset} BPM
              </button>
            ))}
          </div>
          {props.bestScore > 0 && (
            <p className="font-mono text-xs text-emerald-300">
              Your Best: {props.bestScore}/100
              {props.bestMae !== null ? ` (±${props.bestMae}ms)` : ""}
            </p>
          )}
          <button
            type="button"
            onClick={() => void startTest()}
            className="rounded-none bg-brand px-7 py-3 text-sm font-black text-slate-950 transition hover:bg-brand-hover"
          >
            Start {bpm} BPM Test
          </button>
        </div>
      )}

      {phase === "running" && (
        <div className="flex w-full max-w-xl flex-col items-center gap-4 rounded-none border border-white/15 bg-[#1B1E26] p-5">
          <div className="flex w-full items-center justify-between text-xs font-bold">
            <span className={isBlindPhase ? "text-rose-300" : "text-[#FF6B6B]"}>
              {isBlindPhase ? "SILENT! HOLD THE TEMPO..." : "GUIDED CLICK · LOCK IN"}
            </span>
            <span className="font-mono text-slate-300">
              Beat {Math.max(1, currentBeat)} / {TOTAL_BEATS}
            </span>
          </div>

          {/* 16 beat progress dots */}
          <div className="grid grid-cols-8 place-items-center gap-2 sm:flex sm:flex-wrap sm:justify-center sm:gap-1.5">
            {Array.from({ length: TOTAL_BEATS }, (_, idx) => {
              const b = idx + 1
              const isBlind = b > GUIDED_BEATS
              const active = b === currentBeat
              const past = b < currentBeat
              return (
                <span
                  key={b}
                  className={`h-3 w-3 rounded-full transition ${
                    active
                      ? isBlind
                        ? "scale-125 bg-rose-400 shadow-[0_0_12px_rgba(251,113,133,0.9)]"
                        : "scale-125 bg-[#FF6B6B] shadow-[0_0_12px_rgba(251,191,36,0.9)]"
                      : past
                        ? isBlind
                          ? "bg-rose-500/45"
                          : "bg-amber-500/50"
                        : isBlind
                          ? "bg-slate-800 ring-1 ring-slate-600"
                          : "bg-slate-700"
                  }`}
                />
              )
            })}
          </div>

          <button
            type="button"
            onPointerDown={(event) => {
              event.preventDefault()
              handleTap()
            }}
            className={`flex h-24 w-full touch-none flex-col items-center justify-center rounded-none border-2 text-lg font-black tracking-wider uppercase transition ${
              padFlash
                ? "scale-[0.98] border-amber-200 bg-[#FF6B6B] text-slate-950"
                : isBlindPhase
                  ? "border-rose-400/70 bg-rose-950/40 text-rose-100 hover:border-rose-300"
                  : "border-[#FF6B6B]/60 bg-[#12141A] text-[#FF6B6B] hover:border-amber-300"
            }`}
          >
            <span>{isBlindPhase ? "TAP BLIND BEAT" : "TAP WITH CLICK"}</span>
            <span className="mt-1 font-mono text-[11px] font-semibold opacity-75">
              Space / Enter / Tap · Recorded {blindCount}/8
            </span>
          </button>

          <p className="h-4 font-mono text-xs text-slate-400">
            {isBlindPhase ? "Listening disabled — trust your inner clock." : lastDelta !== null ? formatSignedMs(lastDelta) : ""}
          </p>
        </div>
      )}

      {phase === "done" && result && (
        <div className="flex w-full max-w-2xl flex-col items-center gap-3 rounded-none border border-white/15 bg-[#1B1E26] p-5">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span
              className="rounded-none px-3 py-1 text-sm font-black text-slate-950"
              style={{ backgroundColor: result.verdictAccent }}
            >
              {result.verdictTitle}
            </span>
            <span className="font-mono text-3xl font-black text-white">{result.score}/100</span>
            <span className="font-mono text-xs text-slate-300">
              ±{result.maeMs}ms · Drift {formatSignedMs(result.meanDriftMs)}
            </span>
          </div>
          <p className="text-xs text-slate-300">{result.verdictTagline}</p>

          {/* 8-beat SVG drift curve */}
          <div className="w-full rounded-none border border-white/15 bg-[#12141A]/90 p-3">
            <svg viewBox="0 0 600 130" className="h-auto w-full" role="img" aria-label="8-beat blind tempo drift curve">
              <rect x="44" y="48" width="530" height="34" fill="rgba(16,185,129,0.14)" rx="4" />
              <line x1="44" y1="65" x2="574" y2="65" stroke="rgba(255,255,255,0.4)" strokeDasharray="4 4" />
              <text x="6" y="20" fontSize="10" fill="#94a3b8" fontFamily="monospace">LATE</text>
              <text x="14" y="69" fontSize="10" fill="#cbd5e1" fontFamily="monospace">0ms</text>
              <text x="6" y="118" fontSize="10" fill="#94a3b8" fontFamily="monospace">RUSH</text>
              {(() => {
                const pts = result.samples.map((s, idx) => {
                  const x = 68 + (idx / 7) * 484
                  const clamped = s.deltaMs === null ? 0 : Math.max(-100, Math.min(100, s.deltaMs))
                  const y = 65 - (clamped / 100) * 48
                  return { x, y, s }
                })
                const pathD = pts
                  .filter((p) => p.s.deltaMs !== null)
                  .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
                  .join(" ")
                return (
                  <g>
                    {pathD ? <path d={pathD} fill="none" stroke={result.verdictAccent} strokeWidth="2.8" /> : null}
                    {pts.map((p) => (
                      <g key={p.s.beatIndex}>
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={p.s.deltaMs === null ? 4 : 5.5}
                          fill={p.s.deltaMs === null ? "#f43f5e" : result.verdictAccent}
                        />
                        <text
                          x={p.x}
                          y={p.y - 10}
                          textAnchor="middle"
                          fontSize="9.5"
                          fill="#e2e8f0"
                          fontFamily="monospace"
                        >
                          {p.s.deltaMs === null ? "X" : formatSignedMs(p.s.deltaMs)}
                        </text>
                        <text x={p.x} y={124} textAnchor="middle" fontSize="9.5" fill="#64748b" fontFamily="monospace">
                          B{p.s.beatIndex + 1}
                        </text>
                      </g>
                    ))}
                  </g>
                )
              })()}
            </svg>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => void handleSharePng(false)}
              className="rounded-none bg-brand px-4 py-2 text-xs font-bold text-slate-950 hover:bg-brand-hover"
            >
              {copiedMode === "img" ? "Image Copied!" : "Copy PNG Poster"}
            </button>
            <button
              type="button"
              onClick={() => void handleSharePng(true)}
              className="rounded-none border border-[#FF6B6B]/50 bg-[#FF6B6B]/10 px-3.5 py-2 text-xs font-semibold text-[#FF6B6B] hover:border-amber-300"
            >
              Save PNG
            </button>
            <button
              type="button"
              onClick={() => void handleShareText()}
              className="rounded-none border border-white/25 px-3.5 py-2 text-xs font-semibold text-white hover:border-brand"
            >
              {copiedMode === "text" ? "Copied!" : "Copy Text"}
            </button>
            <button
              type="button"
              onClick={() => void startTest()}
              className="rounded-none border border-white/15 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:border-slate-500"
            >
              Retry
            </button>
          </div>

          <LeaderboardSubmitBar
            board="tempo"
            boardKey={String(result.bpm)}
            playerToken={props.playerToken}
            playerName={props.playerName}
            score={result.score}
            accuracy={result.score}
            grade={gradeFromAccuracy(result.score)}
            maeMs={result.maeMs}
            strictTiming={props.strictTiming}
            deltas={result.samples.map((s) => s.deltaMs)}
            meta={{ bpm: result.bpm, verdict: result.verdictTitle }}
            onSavePlayerName={props.onSavePlayerName}
            onOpenLeaderboard={props.onOpenLeaderboard}
          />
        </div>
      )}
    </div>
  )
}
