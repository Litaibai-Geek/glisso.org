"use client"

import { useEffect, useRef, useState } from "react"
import { notifyGameAudioStart } from "./GlissoRadioPlayer"
import { RhythmAudioEngine } from "./rhythmAudio"
import {
  encodeMusicalCardHash,
  formatSongShareText,
  gradeFromAccuracy,
  sanitizeCardText,
  type GrooveStyle,
  type JudgmentKind,
  type MusicalCardPayload,
  type SongDefinition,
  type SoundKit,
} from "./rhythmTypes"
import {
  copyCanvasImage,
  downloadCanvasPng,
  renderSongCardPosterCanvas,
} from "./shareCardCanvas"
import { SONG_THEME_META } from "./songLibrary"

type SongGreetingCardViewProps = {
  song: SongDefinition
  /** Set to "incoming" when opened from a shared #card= link, or "share" after playing. */
  variant: "incoming" | "share"
  toName: string
  fromName: string
  wishText: string
  soundKit: SoundKit
  grooveStyle: GrooveStyle
  accuracy: number
  maeMs: number
  score: number
  offsets: Array<number | null>
  judgments: JudgmentKind[]
  muted: boolean
  onUpdateMeta?: (patch: { to?: string; from?: string; wish?: string }) => void
  onPlaySong: () => void
  onPickAnotherSong: () => void
  onCloseIncoming?: () => void
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      window.getSelection()?.removeAllRanges()
      return true
    }
  } catch {
    // Fall back below.
  }
  const area = document.createElement("textarea")
  area.value = text
  area.setAttribute("readonly", "")
  area.style.position = "fixed"
  area.style.left = "-9999px"
  area.style.top = "0"
  area.style.opacity = "0"
  try {
    document.body.appendChild(area)
    area.focus({ preventScroll: true })
    area.select()
    area.setSelectionRange(0, text.length)
    return document.execCommand("copy")
  } catch {
    return false
  } finally {
    area.remove()
    window.getSelection()?.removeAllRanges()
  }
}

function barHeightForSample(judgment: JudgmentKind | undefined, offset: number | null | undefined, idx: number): number {
  const pulse = 0.85 + Math.sin(idx * 0.7) * 0.15
  if (judgment === "perfect") {
    const tightness = offset === null || offset === undefined ? 0.9 : 1 - Math.min(Math.abs(offset), 70) / 140
    return Math.round(Math.max(14, Math.min(32, 32 * tightness * pulse)))
  }
  if (judgment === "good") return Math.round(20 * pulse)
  if (judgment === "early" || judgment === "late") return Math.round(13 * pulse)
  return 6
}

function barColorForJudgment(judgment: JudgmentKind | undefined): string {
  if (judgment === "perfect") return "#34d399"
  if (judgment === "good") return "#fbbf24"
  if (judgment === "early" || judgment === "late" || judgment === "miss") return "#FF6B6B"
  return "#F4F5F6"
}

/** NULLWAVE-styled Musical Greeting Card with live judgment waveform playback deck. */
export function SongGreetingCardView(props: SongGreetingCardViewProps) {
  const { song } = props
  const theme = SONG_THEME_META[song.theme]
  const grade = gradeFromAccuracy(props.accuracy)

  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [copiedState, setCopiedState] = useState<"none" | "link" | "text" | "img">("none")

  const engineRef = useRef<RhythmAudioEngine | null>(null)
  const rafRef = useRef<number | null>(null)

  useEffect(() => {
    engineRef.current = new RhythmAudioEngine()
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current)
      engineRef.current?.dispose()
      engineRef.current = null
    }
  }, [])

  const stopAudio = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    engineRef.current?.stopScheduled()
    setPlaying(false)
    setProgress(0)
  }

  const playRecording = async () => {
    if (playing) {
      stopAudio()
      return
    }
    notifyGameAudioStart()
    const engine = engineRef.current ?? new RhythmAudioEngine()
    engineRef.current = engine
    engine.setMuted(props.muted)
    await engine.ensureUnlocked()
    const startSec = engine.nowSeconds() + 0.12
    const durationSec = engine.scheduleRecordedSongPlayback({
      startTimeSec: startSec,
      phrases: song.phrases,
      offsets: props.offsets,
      soundKit: props.soundKit,
      backingStyle: "groove",
      grooveStyle: props.grooveStyle,
    })
    if (durationSec <= 0) return
    setPlaying(true)
    const tick = () => {
      const elapsed = engine.nowSeconds() - startSec
      const p = Math.max(0, Math.min(1, elapsed / durationSec))
      setProgress(p)
      if (elapsed >= durationSec + 0.25) {
        stopAudio()
        return
      }
      rafRef.current = window.requestAnimationFrame(tick)
    }
    rafRef.current = window.requestAnimationFrame(tick)
  }

  const buildGiftUrl = (): string => {
    const payload: MusicalCardPayload = {
      s: song.id,
      to: sanitizeCardText(props.toName, 20) || "Friend",
      fr: sanitizeCardText(props.fromName, 16) || "Someone",
      w: sanitizeCardText(props.wishText, 48),
      k: props.soundKit,
      a: props.accuracy,
      p: props.maeMs,
      o: props.offsets,
    }
    return `${window.location.origin}${window.location.pathname}${encodeMusicalCardHash(payload)}`
  }

  const handleCopyLink = async (withMessage: boolean) => {
    const url = buildGiftUrl()
    const content = withMessage
      ? formatSongShareText({
          songTitle: song.title,
          emoji: song.emoji,
          to: sanitizeCardText(props.toName, 20) || "Friend",
          from: sanitizeCardText(props.fromName, 16) || "Someone",
          wish: sanitizeCardText(props.wishText, 48),
          accuracy: props.accuracy,
          grade,
          url,
        })
      : url
    const ok = await copyTextSafe(content)
    if (ok) {
      window.getSelection()?.removeAllRanges()
      setCopiedState(withMessage ? "text" : "link")
      window.setTimeout(() => setCopiedState("none"), 2400)
    }
  }

  const handlePoster = async (downloadOnly: boolean) => {
    const canvas = renderSongCardPosterCanvas({
      song,
      to: sanitizeCardText(props.toName, 20) || "Friend",
      from: sanitizeCardText(props.fromName, 16) || "Someone",
      wish: sanitizeCardText(props.wishText, 48),
      accuracy: props.accuracy,
      grade,
      maeMs: props.maeMs,
      score: props.score,
      judgments: props.judgments,
    })
    const filename = `glisso-${song.id}-card.png`
    if (downloadOnly) {
      downloadCanvasPng(canvas, filename)
      return
    }
    const status = await copyCanvasImage(canvas, filename)
    if (status === "copied") {
      setCopiedState("img")
      window.setTimeout(() => setCopiedState("none"), 2400)
    }
  }

  const totalBars = Math.max(24, Math.min(48, props.judgments.length || 32))
  const activeHeadIdx = playing ? Math.floor(progress * totalBars) : -1

  return (
    <div
      className="my-auto mx-auto flex w-full max-w-3xl flex-col gap-4 rounded-none border border-white/20 bg-[#12141A] p-5 text-left text-[#F4F5F6] shadow-2xl"
      style={{ borderTopWidth: 3, borderTopColor: theme.accent }}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <p
            className="text-[10.5px] font-bold tracking-[0.22em] uppercase"
            style={{ color: theme.accent }}
          >
            {props.variant === "incoming"
              ? `${song.emoji} A Musical Card for ${props.toName}`
              : `${song.emoji} ${theme.label} Ready`}
          </p>
          <h2 className="nw-display mt-1 text-2xl font-bold text-[#F4F5F6] sm:text-3xl">
            {song.title}
          </h2>
          <p className="mt-0.5 text-[11px] tracking-[0.08em] text-[#F4F5F6]/55 uppercase tabular-nums">
            {song.composer} · By <strong className="text-[#F4F5F6]">{props.fromName || "Someone"}</strong> · {song.meter} · {song.bpm} BPM
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="text-right tabular-nums">
            <p className="text-3xl font-bold leading-none text-[#F4F5F6]">{props.accuracy}%</p>
            <p className="mt-0.5 text-[10px] tracking-[0.12em] text-[#F4F5F6]/55">±{props.maeMs}MS</p>
          </div>
          <span
            className="flex h-12 w-12 items-center justify-center rounded-none text-2xl font-black text-[#12141A]"
            style={{ backgroundColor: theme.accent }}
          >
            {grade}
          </span>
        </div>
      </div>

      {/* Live Wish Display */}
      {props.wishText && (
        <blockquote
          className="border-l-2 bg-[#1B1E26] px-4 py-2.5 text-sm italic text-[#F4F5F6]/90"
          style={{ borderLeftColor: theme.accent }}
        >
          “{props.wishText}”
        </blockquote>
      )}

      {/* NULLWAVE Circular-Play + Live Performance Judgment Waveform Deck */}
      <div className="flex items-center gap-3.5 border border-white/15 bg-[#0C0E12] p-3">
        <button
          type="button"
          onClick={() => void playRecording()}
          aria-label={playing ? "Stop playback" : "Play recorded performance"}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F4F5F6] text-[#12141A] transition hover:scale-105 ${
            playing ? "ring-2 ring-[#FF6B6B]" : ""
          }`}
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
          <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <span className="text-[11px] font-bold text-[#F4F5F6] sm:text-xs">
              {props.variant === "incoming"
                ? `${props.fromName}'s Live Recording`
                : "Your Recorded Performance"}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[10px] font-bold tracking-[0.14em] uppercase tabular-nums">
              {playing ? (
                <>
                  <span className="nw-live-dot" aria-hidden="true" />
                  <span className="text-[#FF6B6B]">{Math.round(progress * 100)}%</span>
                </>
              ) : (
                <span className="text-[#F4F5F6]/50">{props.judgments.length} NOTES</span>
              )}
            </span>
          </div>

          <div
            className="mt-2 flex h-8 items-center gap-[2px]"
            role="img"
            aria-label="Recorded rhythm timing waveform"
          >
            {Array.from({ length: totalBars }, (_, i) => {
              const srcIdx = Math.floor((i / totalBars) * Math.max(1, props.judgments.length))
              const j = props.judgments[srcIdx]
              const off = props.offsets[srcIdx]
              const h = barHeightForSample(j, off, i)
              const isHead = playing && i === activeHeadIdx
              const passed = playing ? i < activeHeadIdx : i < Math.floor(totalBars * 0.4)
              const color = isHead
                ? "#FFFFFF"
                : passed
                  ? barColorForJudgment(j)
                  : "rgba(244, 245, 246, 0.22)"
              return (
                <span
                  key={i}
                  className="flex-1 transition-colors duration-75"
                  style={{ height: `${h}px`, backgroundColor: color }}
                />
              )
            })}
          </div>
        </div>
      </div>

      {/* Personalize Card Inputs (Share Mode) */}
      {props.variant === "share" && props.onUpdateMeta && (
        <div className="grid gap-2 sm:grid-cols-3">
          <input
            type="text"
            maxLength={20}
            value={props.toName}
            onChange={(e) => props.onUpdateMeta?.({ to: e.target.value })}
            placeholder="To (e.g. Sarah)"
            aria-label="Recipient name"
            className="rounded-none border border-white/15 bg-[#1B1E26] px-3 py-2 text-xs text-[#F4F5F6] placeholder:text-[#F4F5F6]/40 focus:border-[#FF6B6B] focus:outline-none"
          />
          <input
            type="text"
            maxLength={16}
            value={props.fromName}
            onChange={(e) => props.onUpdateMeta?.({ from: e.target.value })}
            placeholder="From (Your name)"
            aria-label="Sender name"
            className="rounded-none border border-white/15 bg-[#1B1E26] px-3 py-2 text-xs text-[#F4F5F6] placeholder:text-[#F4F5F6]/40 focus:border-[#FF6B6B] focus:outline-none"
          />
          <input
            type="text"
            maxLength={48}
            value={props.wishText}
            onChange={(e) => props.onUpdateMeta?.({ wish: e.target.value })}
            placeholder="Short message…"
            aria-label="Greeting message"
            className="rounded-none border border-white/15 bg-[#1B1E26] px-3 py-2 text-xs text-[#F4F5F6] placeholder:text-[#F4F5F6]/40 focus:border-[#FF6B6B] focus:outline-none"
          />
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
        {props.variant === "share" ? (
          <>
            <button
              type="button"
              onClick={() => void handleCopyLink(false)}
              className="nw-chamfer px-5 py-2.5 text-[11px] font-bold tracking-[0.12em] text-[#12141A] uppercase transition hover:brightness-110"
              style={{ backgroundColor: theme.accent }}
            >
              {copiedState === "link" ? "Gift Link Copied!" : "Copy Musical Gift Link"}
            </button>
            <button
              type="button"
              onClick={() => void handlePoster(false)}
              className="rounded-none border border-white/25 bg-[#1B1E26] px-3.5 py-2.5 text-[11px] font-bold tracking-[0.1em] text-[#F4F5F6] uppercase hover:border-[#FF6B6B]"
            >
              {copiedState === "img" ? "Card Copied!" : "Copy PNG Card"}
            </button>
            <button
              type="button"
              onClick={() => void handlePoster(true)}
              className="rounded-none border border-white/15 px-3 py-2.5 text-[11px] font-medium tracking-[0.1em] text-[#F4F5F6]/80 uppercase hover:border-white/40"
            >
              Save PNG
            </button>
            <button
              type="button"
              onClick={() => void handleCopyLink(true)}
              className="rounded-none border border-white/15 px-3 py-2.5 text-[11px] font-medium tracking-[0.1em] text-[#F4F5F6]/80 uppercase hover:border-white/40"
            >
              {copiedState === "text" ? "Message Copied!" : "Copy Invite Text"}
            </button>
            <button
              type="button"
              onClick={() => {
                stopAudio()
                props.onPlaySong()
              }}
              className="rounded-none border border-white/15 px-3 py-2.5 text-[11px] font-medium tracking-[0.1em] text-[#F4F5F6]/80 uppercase hover:border-white/40"
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={() => {
                stopAudio()
                props.onPickAnotherSong()
              }}
              className="rounded-none border border-white/15 px-3 py-2.5 text-[11px] font-medium tracking-[0.1em] text-[#F4F5F6]/80 uppercase hover:border-white/40"
            >
              More Songs
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => {
                stopAudio()
                props.onCloseIncoming?.()
                props.onPlaySong()
              }}
              className="nw-chamfer px-6 py-2.5 text-xs font-bold tracking-[0.12em] text-[#12141A] uppercase transition hover:brightness-110"
              style={{ backgroundColor: theme.accent }}
            >
              🎹 Play This Song Yourself
            </button>
            <button
              type="button"
              onClick={() => {
                stopAudio()
                props.onCloseIncoming?.()
                props.onPickAnotherSong()
              }}
              className="rounded-none border border-white/25 bg-[#1B1E26] px-4 py-2.5 text-xs font-bold tracking-[0.1em] text-[#F4F5F6] uppercase hover:border-[#FF6B6B]"
            >
              🎁 Send a Card Back
            </button>
          </>
        )}
      </div>
    </div>
  )
}
