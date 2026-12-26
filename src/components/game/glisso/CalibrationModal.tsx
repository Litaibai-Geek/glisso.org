"use client"

import { useEffect, useRef, useState } from "react"
import { RhythmAudioEngine } from "./rhythmAudio"
import {
  MAX_AUDIO_OFFSET_MS,
  MIN_AUDIO_OFFSET_MS,
  formatSignedMs,
} from "./rhythmTypes"

type CalibrationModalProps = {
  currentOffsetMs: number
  muted: boolean
  onSaveOffset: (offsetMs: number) => void
  onClose: () => void
}

const CAL_BPM = 100
const CAL_TOTAL_BEATS = 12
const IGNORE_FIRST_BEATS = 2

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length === 0) return 0
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0
  return Math.round(((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2)
}

/** Inline 5-second Web Audio latency calibration tool for Bluetooth headphones and mobile devices. */
export function CalibrationModal(props: CalibrationModalProps) {
  const [draftOffset, setDraftOffset] = useState(props.currentOffsetMs)
  const [running, setRunning] = useState(false)
  const [samples, setSamples] = useState<number[]>([])
  const [beatNum, setBeatNum] = useState<number | null>(null)

  const engineRef = useRef<RhythmAudioEngine | null>(null)
  const startSecRef = useRef(0)
  const rafRef = useRef<number | null>(null)
  const runningRef = useRef(false)

  runningRef.current = running

  useEffect(() => {
    engineRef.current = new RhythmAudioEngine()
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
      engineRef.current?.dispose()
      engineRef.current = null
    }
  }, [])

  const stopRun = () => {
    setRunning(false)
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    engineRef.current?.stopScheduled()
    setBeatNum(null)
  }

  const startCalibration = async () => {
    const engine = engineRef.current ?? new RhythmAudioEngine()
    engineRef.current = engine
    engine.setMuted(props.muted)
    setSamples([])
    await engine.ensureUnlocked()

    const startSec = engine.scheduleCalibrationClicks({
      bpm: CAL_BPM,
      totalBeats: CAL_TOTAL_BEATS,
    })
    startSecRef.current = startSec
    setRunning(true)

    const secPerBeat = 60 / CAL_BPM
    const loop = () => {
      const elapsed = engine.nowSeconds() - startSecRef.current
      const beat = Math.floor(elapsed / secPerBeat) + 1
      if (elapsed >= 0 && beat <= CAL_TOTAL_BEATS) {
        setBeatNum(beat)
      }
      if (elapsed > CAL_TOTAL_BEATS * secPerBeat + 0.35) {
        stopRun()
        return
      }
      rafRef.current = window.requestAnimationFrame(loop)
    }
    rafRef.current = window.requestAnimationFrame(loop)
  }

  const recordTap = () => {
    if (!runningRef.current || !engineRef.current) return
    const secPerBeat = 60 / CAL_BPM
    const elapsed = engineRef.current.nowSeconds() - startSecRef.current
    const nearestBeat = Math.round(elapsed / secPerBeat)
    if (nearestBeat < IGNORE_FIRST_BEATS || nearestBeat >= CAL_TOTAL_BEATS) return
    const deltaMs = Math.round((elapsed - nearestBeat * secPerBeat) * 1000)
    if (Math.abs(deltaMs) > 250) return

    setSamples((prev) => {
      const next = [...prev, deltaMs].slice(-8)
      const clamped = Math.max(MIN_AUDIO_OFFSET_MS, Math.min(MAX_AUDIO_OFFSET_MS, median(next)))
      setDraftOffset(clamped)
      return next
    })
  }

  useEffect(() => {
    const isSpaceKey = (event: KeyboardEvent) =>
      event.code === "Space" || event.key === " " || event.key === "Spacebar"

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (event.repeat) return
        stopRun()
        props.onClose()
        return
      }
      if (runningRef.current && (isSpaceKey(event) || event.key === "Enter" || event.code === "Enter")) {
        event.preventDefault()
        if (!event.repeat) recordTap()
      }
    }
    const onKeyPress = (event: KeyboardEvent) => {
      if (runningRef.current && isSpaceKey(event)) {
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Audio latency calibration"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          stopRun()
          props.onClose()
        }
      }}
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-[#12141A]/95 p-4 pt-6 backdrop-blur-sm sm:items-center sm:pt-4"
    >
      <div className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-4 overflow-y-auto rounded-none border border-white/15 bg-[#1B1E26] p-5 text-white shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-brand uppercase">
              Audio Latency Calibration
            </p>
            <h3 className="mt-1 text-xl font-bold">Bluetooth & Device Sync</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              stopRun()
              props.onClose()
            }}
            className="rounded-none border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:text-white"
          >
            Close
          </button>
        </div>

        <p className="text-xs leading-5 text-slate-300">
          Tap <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px]">Space</kbd> or the pad
          below in time with the 100 BPM click (first 2 beats are warmup). Positive offset compensates for
          Bluetooth headphone delay.
        </p>

        <div className="rounded-none border border-white/15 bg-[#12141A]/85 p-3 text-center">
          <p className="text-[11px] font-semibold text-slate-400">Active Timing Offset</p>
          <p className="mt-0.5 font-mono text-3xl font-black text-[#FF6B6B]">
            {formatSignedMs(draftOffset)}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <span className="font-mono text-[10px] text-slate-500">-180</span>
            <input
              type="range"
              min={MIN_AUDIO_OFFSET_MS}
              max={MAX_AUDIO_OFFSET_MS}
              step={1}
              value={draftOffset}
              onChange={(event) => setDraftOffset(Number(event.target.value))}
              aria-label="Manual audio latency offset in milliseconds"
              className="flex-1 accent-[#FF6B6B]"
            />
            <span className="font-mono text-[10px] text-slate-500">+180</span>
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-slate-400">
            {running
              ? `Beat ${beatNum ?? 1} / ${CAL_TOTAL_BEATS} · Samples: ${samples.length}`
              : samples.length > 0
                ? `Measured median from ${samples.length} taps: ${formatSignedMs(median(samples))}`
                : "No taps measured yet."}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {!running ? (
            <button
              type="button"
              onClick={() => void startCalibration()}
              className="rounded-none bg-brand px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-brand-hover"
            >
              Start Click Test
            </button>
          ) : (
            <button
              type="button"
              onPointerDown={(event) => {
                event.preventDefault()
                recordTap()
              }}
              className="rounded-none border-2 border-amber-300 bg-[#FF6B6B]/20 px-4 py-2.5 text-xs font-black text-[#FF6B6B] transition active:bg-[#FF6B6B] active:text-slate-950"
            >
              TAP WITH CLICK
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              stopRun()
              setDraftOffset(0)
              setSamples([])
            }}
            className="rounded-none border border-white/15 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-slate-500"
          >
            Reset 0ms
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            stopRun()
            props.onSaveOffset(draftOffset)
            props.onClose()
          }}
          className="w-full rounded-none bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-emerald-400"
        >
          Save Offset ({formatSignedMs(draftOffset)})
        </button>
      </div>
    </div>
  )
}
