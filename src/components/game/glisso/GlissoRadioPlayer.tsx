"use client"

import { useEffect, useRef, useState } from "react"
import { activatePlaybackAudioSession } from "./rhythmAudio"

export type RadioStationId = "neosoul" | "lofi" | "synthwave" | "waltz68"

type RadioStation = {
  id: RadioStationId
  title: string
  tags: string
  bpm: number
  beatsPerBar: number
  chords: number[][]
  bass: number[]
  rainLevel: number
  pattern: "neosoul" | "lofi" | "synthwave" | "waltz68"
}

const STATIONS: RadioStation[] = [
  {
    id: "neosoul",
    title: "Velvet Pocket",
    tags: "NEO-SOUL · 4/4 · 92 BPM",
    bpm: 92,
    beatsPerBar: 4,
    chords: [
      [57, 60, 64, 67], // Am7
      [53, 57, 60, 64], // Fmaj7
      [50, 53, 57, 60], // Dm7
      [52, 55, 59, 62], // Em7
    ],
    bass: [45, 41, 38, 40],
    rainLevel: 0.015,
    pattern: "neosoul",
  },
  {
    id: "lofi",
    title: "Paper & Rain",
    tags: "LO-FI · 4/4 · 84 BPM",
    bpm: 84,
    beatsPerBar: 4,
    chords: [
      [55, 59, 62, 66], // Gmaj7
      [52, 55, 59, 62], // Em7
      [48, 52, 55, 59], // Cmaj7
      [50, 54, 57, 60], // D7
    ],
    bass: [43, 40, 36, 38],
    rainLevel: 0.045,
    pattern: "lofi",
  },
  {
    id: "synthwave",
    title: "Pulse Grid",
    tags: "SYNTHWAVE · 4/4 · 108 BPM",
    bpm: 108,
    beatsPerBar: 4,
    chords: [
      [57, 60, 64], // Am
      [53, 57, 60], // F
      [48, 52, 55], // C
      [55, 59, 62], // G
    ],
    bass: [45, 41, 36, 43],
    rainLevel: 0,
    pattern: "synthwave",
  },
  {
    id: "waltz68",
    title: "Compound Sway",
    tags: "6/8 STUDY · 66 BPM",
    bpm: 66,
    beatsPerBar: 6,
    chords: [
      [57, 60, 64], // Am
      [55, 59, 62], // G
      [53, 57, 60], // F
      [52, 56, 59], // E
    ],
    bass: [45, 43, 41, 40],
    rainLevel: 0.012,
    pattern: "waltz68",
  },
]

const BAR_COUNT = 44
const BASE_ENVELOPE: number[] = Array.from({ length: BAR_COUNT }, (_, i) => {
  const wave =
    Math.sin(i * 0.42) * 0.28 +
    Math.cos(i * 1.13 + 0.8) * 0.22 +
    Math.sin(i * 0.17 + 1.4) * 0.18
  return Math.max(0.16, Math.min(0.95, 0.52 + wave))
})

const GAME_AUDIO_START_EVENT = "glisso:game-audio-start"

/** Broadcasts that gameplay audio is starting so any ambient radio player fades out cleanly. */
export function notifyGameAudioStart(): void {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent(GAME_AUDIO_START_EVENT))
}

function midiToHz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12)
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const mm = String(Math.floor(s / 60)).padStart(2, "0")
  const ss = String(s % 60).padStart(2, "0")
  return `${mm}:${ss}`
}

/** NULLWAVE-styled pure Web Audio ambient rhythm radio deck with live Canvas bar waveform. */
export function GlissoRadioPlayer(props: {
  variant?: "hero" | "feature" | "guide"
  initialStation?: RadioStationId
  className?: string
}) {
  const initialIdx = props.initialStation
    ? Math.max(0, STATIONS.findIndex((s) => s.id === props.initialStation))
    : 0
  const [stationIdx, setStationIdx] = useState(initialIdx)
  const [playing, setPlaying] = useState(false)
  const [elapsedSec, setElapsedSec] = useState(0)

  const ctxRef = useRef<AudioContext | null>(null)
  const masterGainRef = useRef<GainNode | null>(null)
  const rainSourceRef = useRef<AudioBufferSourceNode | null>(null)
  const schedulerRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)
  const nextStepTimeRef = useRef(0)
  const stepCountRef = useRef(0)
  const startWallRef = useRef(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const stationIdxRef = useRef(stationIdx)
  const playingRef = useRef(playing)

  stationIdxRef.current = stationIdx
  playingRef.current = playing

  const activeStation = STATIONS[stationIdx] ?? STATIONS[0]!

  const drawWaveform = (phase: number, isLive: boolean) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const width = canvas.clientWidth || 300
    const height = canvas.clientHeight || 28
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)

    const gap = 2.5
    const barW = Math.max(2, (width - gap * (BAR_COUNT - 1)) / BAR_COUNT)
    const headIdx = isLive ? Math.floor((phase * 5.2) % BAR_COUNT) : Math.floor(BAR_COUNT * 0.42)

    for (let i = 0; i < BAR_COUNT; i += 1) {
      const base = BASE_ENVELOPE[i] ?? 0.5
      const anim = isLive ? 0.72 + Math.sin(phase * 6.5 + i * 0.55) * 0.28 : 1
      const barH = Math.max(3, Math.round(height * base * anim))
      const x = i * (barW + gap)
      const y = (height - barH) / 2
      if (isLive && i === headIdx) {
        ctx.fillStyle = "#FF6B6B"
      } else if (i < headIdx) {
        ctx.fillStyle = "#F4F5F6"
      } else {
        ctx.fillStyle = "rgba(244, 245, 246, 0.28)"
      }
      ctx.fillRect(x, y, barW, barH)
    }
  }

  const stopAudio = () => {
    if (schedulerRef.current !== null) {
      window.clearInterval(schedulerRef.current)
      schedulerRef.current = null
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    try {
      rainSourceRef.current?.stop()
    } catch {
      // Ignore already stopped noise source.
    }
    rainSourceRef.current = null

    const ctx = ctxRef.current
    const master = masterGainRef.current
    if (ctx && master) {
      try {
        master.gain.cancelScheduledValues(ctx.currentTime)
        master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.04)
      } catch {
        // Ignore fade-out failure on suspended context.
      }
    }
    setPlaying(false)
    playingRef.current = false
    drawWaveform(0, false)
  }

  const scheduleStep = (ctx: AudioContext, dest: AudioNode, station: RadioStation, time: number, step: number) => {
    const stepsPerBar = station.pattern === "waltz68" ? 6 : 8
    const barIdx = Math.floor(step / stepsPerBar) % station.chords.length
    const pos = step % stepsPerBar
    const chord = station.chords[barIdx] ?? [57, 60, 64]
    const bassMidi = station.bass[barIdx] ?? 45
    const stepDur =
      station.pattern === "waltz68" ? 60 / station.bpm / 3 : 60 / station.bpm / 2

    // Warm chord pad / keys
    if (pos === 0 || (station.pattern === "neosoul" && pos === 5)) {
      const chordDur = station.pattern === "waltz68" ? stepDur * 5.6 : stepDur * 4.2
      chord.forEach((midi, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const filter = ctx.createBiquadFilter()
        osc.type = station.pattern === "synthwave" ? "sawtooth" : "triangle"
        osc.frequency.setValueAtTime(midiToHz(midi), time)
        filter.type = "lowpass"
        filter.frequency.setValueAtTime(station.pattern === "lofi" ? 950 : 1400, time)
        gain.gain.setValueAtTime(0.0001, time)
        gain.gain.linearRampToValueAtTime(station.pattern === "lofi" ? 0.045 : 0.055, time + 0.04 + idx * 0.015)
        gain.gain.exponentialRampToValueAtTime(0.0001, time + chordDur)
        osc.connect(filter)
        filter.connect(gain)
        gain.connect(dest)
        osc.start(time)
        osc.stop(time + chordDur + 0.05)
      })
    }

    // Soft bass pulse
    if (
      pos === 0 ||
      (station.pattern === "synthwave" && pos % 2 === 0) ||
      (station.pattern === "neosoul" && pos === 3)
    ) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = station.pattern === "synthwave" ? "sawtooth" : "sine"
      const filter = ctx.createBiquadFilter()
      filter.type = "lowpass"
      filter.frequency.setValueAtTime(station.pattern === "synthwave" ? 420 : 260, time)
      osc.frequency.setValueAtTime(midiToHz(bassMidi), time)
      const dur = stepDur * (station.pattern === "synthwave" ? 0.85 : 2.1)
      gain.gain.setValueAtTime(0.0001, time)
      gain.gain.linearRampToValueAtTime(station.pattern === "synthwave" ? 0.09 : 0.14, time + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur)
      osc.connect(filter)
      filter.connect(gain)
      gain.connect(dest)
      osc.start(time)
      osc.stop(time + dur + 0.04)
    }

    // Subtle kick
    if (pos === 0 || (station.pattern !== "waltz68" && pos === 4 && station.pattern !== "lofi")) {
      const kick = ctx.createOscillator()
      const kGain = ctx.createGain()
      kick.type = "sine"
      kick.frequency.setValueAtTime(118, time)
      kick.frequency.exponentialRampToValueAtTime(44, time + 0.11)
      kGain.gain.setValueAtTime(0.18, time)
      kGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.18)
      kick.connect(kGain)
      kGain.connect(dest)
      kick.start(time)
      kick.stop(time + 0.2)
    }

    // Gentle acoustic chime on 6/8 sway
    if (station.pattern === "waltz68" && (pos === 0 || pos === 3)) {
      const chime = ctx.createOscillator()
      const cGain = ctx.createGain()
      chime.type = "sine"
      chime.frequency.setValueAtTime(midiToHz((chord[pos === 0 ? 2 : 1] ?? 64) + 12), time)
      cGain.gain.setValueAtTime(0.0001, time)
      cGain.gain.linearRampToValueAtTime(0.045, time + 0.015)
      cGain.gain.exponentialRampToValueAtTime(0.0001, time + stepDur * 2.4)
      chime.connect(cGain)
      cGain.connect(dest)
      chime.start(time)
      chime.stop(time + stepDur * 2.5)
    }

    // Soft hi-hat tick
    if (station.pattern === "synthwave" || (station.pattern === "neosoul" && pos % 2 === 1)) {
      const hOsc = ctx.createOscillator()
      const hGain = ctx.createGain()
      hOsc.type = "square"
      hOsc.frequency.setValueAtTime(6200, time)
      hGain.gain.setValueAtTime(0.006, time)
      hGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.03)
      hOsc.connect(hGain)
      hGain.connect(dest)
      hOsc.start(time)
      hOsc.stop(time + 0.035)
    }
  }

  const startRain = (ctx: AudioContext, dest: AudioNode, level: number) => {
    try {
      rainSourceRef.current?.stop()
    } catch {
      // Ignore already stopped.
    }
    rainSourceRef.current = null
    if (level <= 0) return

    const sampleCount = ctx.sampleRate * 2
    const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < sampleCount; i += 1) {
      data[i] = Math.random() * 2 - 1
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = "bandpass"
    filter.frequency.setValueAtTime(1100, ctx.currentTime)
    filter.Q.setValueAtTime(0.7, ctx.currentTime)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(level, ctx.currentTime)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(dest)
    src.start()
    rainSourceRef.current = src
  }

  const startAudio = async (targetIdx: number) => {
    activatePlaybackAudioSession()
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    let ctx = ctxRef.current
    if (!ctx) {
      ctx = new AudioCtx()
      ctxRef.current = ctx
      const master = ctx.createGain()
      master.gain.value = 0.0001
      master.connect(ctx.destination)
      masterGainRef.current = master
    }
    if ((ctx.state as string) !== "running") {
      await ctx.resume()
    }
    const master = masterGainRef.current
    if (!master) return

    if (schedulerRef.current !== null) window.clearInterval(schedulerRef.current)
    if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)

    const station = STATIONS[targetIdx] ?? STATIONS[0]!
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(0.65, ctx.currentTime, 0.08)
    startRain(ctx, master, station.rainLevel)

    nextStepTimeRef.current = ctx.currentTime + 0.08
    stepCountRef.current = 0
    startWallRef.current = performance.now()
    setElapsedSec(0)
    setPlaying(true)
    playingRef.current = true

    schedulerRef.current = window.setInterval(() => {
      const liveCtx = ctxRef.current
      const liveMaster = masterGainRef.current
      const curStation = STATIONS[stationIdxRef.current] ?? STATIONS[0]!
      if (!liveCtx || !liveMaster || !playingRef.current) return
      const stepDur =
        curStation.pattern === "waltz68" ? 60 / curStation.bpm / 3 : 60 / curStation.bpm / 2
      while (nextStepTimeRef.current < liveCtx.currentTime + 0.22) {
        scheduleStep(liveCtx, liveMaster, curStation, nextStepTimeRef.current, stepCountRef.current)
        nextStepTimeRef.current += stepDur
        stepCountRef.current += 1
      }
    }, 60)

    const tick = () => {
      if (!playingRef.current) return
      const sec = (performance.now() - startWallRef.current) / 1000
      setElapsedSec(sec)
      drawWaveform(sec, true)
      rafRef.current = window.requestAnimationFrame(tick)
    }
    rafRef.current = window.requestAnimationFrame(tick)
  }

  const togglePlay = () => {
    if (playing) {
      stopAudio()
    } else {
      void startAudio(stationIdx)
    }
  }

  const switchStation = (delta: number) => {
    const nextIdx = (stationIdx + delta + STATIONS.length) % STATIONS.length
    setStationIdx(nextIdx)
    if (playing) {
      void startAudio(nextIdx)
    }
  }

  const selectStation = (idx: number) => {
    setStationIdx(idx)
    if (playing) {
      void startAudio(idx)
    }
  }

  useEffect(() => {
    drawWaveform(0, false)
    const onGameAudioStart = () => {
      if (playingRef.current) stopAudio()
    }
    window.addEventListener(GAME_AUDIO_START_EVENT, onGameAudioStart)
    return () => {
      window.removeEventListener(GAME_AUDIO_START_EVENT, onGameAudioStart)
      if (schedulerRef.current !== null) window.clearInterval(schedulerRef.current)
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
      try {
        rainSourceRef.current?.stop()
      } catch {
        // Ignore already stopped.
      }
      void ctxRef.current?.close()
      ctxRef.current = null
    }
  }, [])

  const isFeature = props.variant === "feature"

  return (
    <div className={props.className ?? ""}>
      {isFeature && (
        <div className="mb-px grid grid-cols-2 gap-px border border-[#12141A]/15 bg-[#12141A]/15 sm:grid-cols-4">
          {STATIONS.map((station, idx) => {
            const active = idx === stationIdx
            return (
              <button
                key={station.id}
                type="button"
                onClick={() => selectStation(idx)}
                className={`flex flex-col items-start gap-0.5 px-3 py-2.5 text-left transition ${
                  active
                    ? "bg-[#12141A] text-[#F4F5F6]"
                    : "bg-[#F4F5F6] text-[#12141A]/75 hover:bg-white hover:text-[#12141A]"
                }`}
              >
                <span
                  className={`text-[9.5px] font-bold tracking-[0.16em] tabular-nums ${
                    active ? "text-[#FF6B6B]" : "text-[#E5484D]"
                  }`}
                >
                  0{idx + 1} · {station.bpm} BPM
                </span>
                <span className="truncate text-[11px] font-bold">
                  {station.title}
                </span>
              </button>
            )
          })}
        </div>
      )}

      <div
        className={`border border-[#12141A] bg-[#12141A] text-[#F4F5F6] ${
          isFeature ? "p-4" : props.variant === "guide" ? "p-3.5" : "p-3"
        }`}
      >
        {props.variant === "guide" && (
          <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5 text-[9.5px] font-bold tracking-[0.18em] text-[#F4F5F6]/55 uppercase">
            <span>Focus Radio · Synthesized Web Audio</span>
            <span>Auto-pauses when game plays</span>
          </div>
        )}
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? `Pause ${activeStation.title}` : `Play ${activeStation.title}`}
            className={`flex shrink-0 items-center justify-center rounded-full bg-[#F4F5F6] text-[#12141A] transition hover:scale-105 ${
              isFeature ? "h-12 w-12" : "h-11 w-11"
            } ${playing ? "ring-2 ring-[#FF6B6B]" : ""}`}
          >
            {playing ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" />
                <rect x="14" y="5" width="4" height="14" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true">
                <polygon points="6,4 20,12 6,20" />
              </svg>
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className={`truncate font-bold text-[#F4F5F6] ${isFeature ? "text-sm" : "text-xs"}`}>
                {activeStation.title}
              </span>
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-[10px] font-medium tracking-[0.12em] text-[#F4F5F6]/50 tabular-nums">
                  {formatClock(elapsedSec)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => switchStation(-1)}
                    aria-label="Previous station"
                    className="border border-white/15 px-1.5 py-0.5 text-[10px] leading-none text-[#F4F5F6]/70 transition hover:border-[#FF6B6B] hover:text-white"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    onClick={() => switchStation(1)}
                    aria-label="Next station"
                    className="border border-white/15 px-1.5 py-0.5 text-[10px] leading-none text-[#F4F5F6]/70 transition hover:border-[#FF6B6B] hover:text-white"
                  >
                    ›
                  </button>
                </div>
              </div>
            </div>

            <p className="mt-0.5 flex items-center gap-1.5 text-[9.5px] font-medium tracking-[0.16em] text-[#F4F5F6]/50 uppercase">
              <span>{activeStation.tags}</span>
              {playing && (
                <span className="inline-flex items-center gap-1 text-[#FF6B6B]">
                  <span className="nw-live-dot" aria-hidden="true" />
                  LIVE
                </span>
              )}
            </p>

            <canvas
              ref={canvasRef}
              className={`mt-2 block w-full ${isFeature ? "h-8" : "h-6"}`}
              aria-label="Audio waveform visualizer"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
