"use client"

import { useEffect, useRef, useState } from "react"
import { notifyGameAudioStart } from "./GlissoRadioPlayer"
import { RhythmAudioEngine } from "./rhythmAudio"
import {
  encodeMusicalCardHash,
  gradeFromAccuracy,
  sanitizeCardText,
  type GrooveStyle,
  type JudgmentKind,
  type MusicalCardPayload,
  type SongDefinition,
  type SoundKit,
} from "./rhythmTypes"
import {
  renderSongCardPosterCanvas,
  renderVerticalSongCardPosterCanvas,
} from "./shareCardCanvas"
import { SONG_THEME_META } from "./songLibrary"
import { ViralShareBar } from "./ViralShareBar"
import { buildSongCardShareBundle, copyTextSafe } from "./viralShare"
import { createShortCard } from "./sharedCardClient"
import { encodeShortCardHash } from "./sharedCardLogic"
import { trackGameEvent } from "./glissoAnalytics"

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
  nextSongTitle?: string
  onPlayNextSong?: () => void
  leaderboardSlot?: React.ReactNode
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
  const [copiedState, setCopiedState] = useState<"none" | "link">("none")
  const [shortCard, setShortCard] = useState<{ key: string; id: string } | null>(null)
  const [shortPending, setShortPending] = useState(false)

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

  const buildCardPayload = (): MusicalCardPayload => ({
    s: song.id,
    to: sanitizeCardText(props.toName, 20) || "Friend",
    fr: sanitizeCardText(props.fromName, 16) || "Someone",
    w: sanitizeCardText(props.wishText, 48),
    k: props.soundKit,
    a: props.accuracy,
    p: props.maeMs,
    o: props.offsets,
  })

  const safeTo = sanitizeCardText(props.toName, 20) || "Friend"
  const safeFrom = sanitizeCardText(props.fromName, 16) || "Someone"
  const safeWish = sanitizeCardText(props.wishText, 48)
  const cardKey = JSON.stringify([
    song.id,
    safeTo,
    safeFrom,
    safeWish,
    props.soundKit,
    props.accuracy,
    props.maeMs,
  ])
  const activeShortId = shortCard?.key === cardKey ? shortCard.id : null
  const shortHash = activeShortId ? encodeShortCardHash(activeShortId) : undefined

  const ensureShortCardId = async (): Promise<string | null> => {
    if (shortCard?.key === cardKey) {
      return shortCard.id
    }
    setShortPending(true)
    const id = await createShortCard({ kind: "card", payload: buildCardPayload() })
    setShortPending(false)
    if (id) {
      setShortCard({ key: cardKey, id })
    }
    return id
  }

  const handleCopyGiftLink = async (): Promise<string | false> => {
    const origin = window.location.origin
    const pathname = window.location.pathname
    const shortId = await ensureShortCardId()
    const url = shortId
      ? `${origin}${pathname}${encodeShortCardHash(shortId)}`
      : `${origin}${pathname}${encodeMusicalCardHash(buildCardPayload())}`
    const ok = await copyTextSafe(url)
    if (ok) {
      trackGameEvent("share_click", {
        channel: "copy_text",
        context: `glisso-${song.id}-card`,
      })
      window.getSelection()?.removeAllRanges()
      setCopiedState("link")
      window.setTimeout(() => setCopiedState("none"), 2400)
      return shortId ? "Short link copied!" : "Gift link copied!"
    }
    return false
  }

  const giftUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}${window.location.pathname}${shortHash ?? ""}`
      : `https://glisso.org/${shortHash ?? ""}`

  const totalBars = Math.max(24, Math.min(48, props.judgments.length || 32))
  const activeHeadIdx = playing ? Math.floor(progress * totalBars) : -1

  return (
    <div
      className="my-auto mx-auto flex w-full max-w-3xl flex-col gap-3 rounded-none border border-white/20 bg-[#12141A] p-3.5 text-left text-[#F4F5F6] shadow-2xl sm:gap-4 sm:p-5"
      style={{
        borderTopWidth: 3,
        borderTopColor: props.variant === "share" ? "#FF6B6B" : theme.accent,
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5 sm:pb-3">
        <div className="min-w-0">
          <p
            className="text-[10px] font-bold tracking-[0.2em] uppercase sm:text-[10.5px]"
            style={{ color: props.variant === "share" ? "#FF6B6B" : theme.accent }}
          >
            {props.variant === "incoming"
              ? `${song.emoji} A Musical Card for ${props.toName}`
              : "Song Complete"}
          </p>
          <h2 className="nw-display mt-0.5 truncate text-xl font-bold text-[#F4F5F6] sm:mt-1 sm:text-3xl">
            {song.title}
          </h2>
          <p className="mt-0.5 truncate text-[10px] tracking-[0.08em] text-[#F4F5F6]/55 uppercase tabular-nums sm:text-[11px]">
            {props.variant === "incoming"
              ? `${song.composer} · By ${props.fromName || "Someone"} · ${song.meter} · ${song.bpm} BPM`
              : `${song.meter} · ${song.bpm} BPM${props.score > 0 ? ` · ${props.score.toLocaleString()} PTS` : ""}`}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <div className="text-right tabular-nums">
            <p className="text-2xl font-bold leading-none text-[#F4F5F6] sm:text-3xl">{props.accuracy}%</p>
            <p className="mt-0.5 text-[10px] tracking-[0.12em] text-[#F4F5F6]/55">±{props.maeMs}MS</p>
          </div>
          <span
            className="flex h-10 w-10 items-center justify-center rounded-none text-xl font-black text-[#12141A] sm:h-12 sm:w-12 sm:text-2xl"
            style={{ backgroundColor: props.variant === "share" ? "#FF6B6B" : theme.accent }}
          >
            {grade}
          </span>
        </div>
      </div>

      {/* Live Wish Display (Incoming Card Only) */}
      {props.variant === "incoming" && props.wishText && (
        <blockquote
          className="border-l-2 bg-[#1B1E26] px-4 py-2.5 text-sm italic text-[#F4F5F6]/90"
          style={{ borderLeftColor: theme.accent }}
        >
          “{props.wishText}”
        </blockquote>
      )}

      {/* NULLWAVE Circular-Play + Live Performance Judgment Waveform Deck */}
      <div className="flex items-center gap-3 border border-white/15 bg-[#0C0E12] p-2.5 sm:gap-3.5 sm:p-3">
        <button
          type="button"
          onClick={() => void playRecording()}
          aria-label={playing ? "Stop playback" : "Play recorded performance"}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F4F5F6] text-[#12141A] transition hover:scale-105 sm:h-11 sm:w-11 ${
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
            className="mt-1.5 flex h-7 items-center gap-[2px] sm:mt-2 sm:h-8"
            role="img"
            aria-label="Recorded rhythm timing waveform"
          >
            {Array.from({ length: totalBars }, (_, i) => {
              const srcIdx = Math.floor((i / totalBars) * Math.max(1, props.judgments.length))
              const j = props.judgments[srcIdx]
              const off = props.offsets[srcIdx]
              const h = barHeightForSample(j, off, i)
              const isHead = playing && i === activeHeadIdx
              const passed = !playing || i < activeHeadIdx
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

      {/* Action Buttons */}
      <div className="flex flex-col items-center gap-2.5 pt-0.5">
        {props.variant === "share" ? (
          <>
            <div className="grid w-full grid-cols-2 gap-2">
              {props.onPlayNextSong && props.nextSongTitle ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      stopAudio()
                      props.onPlayNextSong?.()
                    }}
                    className="nw-chamfer min-h-11 truncate bg-[#FF6B6B] px-3 py-2.5 text-[11px] font-black tracking-[0.08em] text-[#12141A] uppercase transition hover:bg-[#F4F5F6] sm:text-xs"
                  >
                    Next: {props.nextSongTitle} →
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopAudio()
                      props.onPlaySong()
                    }}
                    className="min-h-11 rounded-none border border-white/25 bg-[#1B1E26] px-3 py-2.5 text-[11px] font-bold tracking-[0.1em] text-[#F4F5F6] uppercase transition hover:border-[#FF6B6B] hover:text-white sm:text-xs"
                  >
                    Play Again
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      stopAudio()
                      props.onPlaySong()
                    }}
                    className="nw-chamfer min-h-11 bg-[#FF6B6B] px-3 py-2.5 text-[11px] font-black tracking-[0.1em] text-[#12141A] uppercase transition hover:bg-[#F4F5F6] sm:text-xs"
                  >
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopAudio()
                      props.onPickAnotherSong()
                    }}
                    className="min-h-11 rounded-none border border-white/25 bg-[#1B1E26] px-3 py-2.5 text-[11px] font-bold tracking-[0.1em] text-[#F4F5F6] uppercase transition hover:border-[#FF6B6B] hover:text-white sm:text-xs"
                  >
                    More Songs
                  </button>
                </>
              )}
            </div>

            {props.leaderboardSlot}

            <ViralShareBar
              compact
              quickCopyLabel={
                shortPending
                  ? "Generating…"
                  : copiedState === "link"
                    ? "Short Link Copied!"
                    : "🔗 Copy Short Link"
              }
              onQuickCopy={handleCopyGiftLink}
              shareLabel="More Share"
              onShareOpen={() => void ensureShortCardId()}
              shareStatusHint={
                shortPending
                  ? "Creating short playback link…"
                  : activeShortId
                    ? `Short link ready: glisso.org/#c=${activeShortId}`
                    : undefined
              }
              secondaryAction={
                props.onPlayNextSong && props.nextSongTitle ? (
                  <button
                    type="button"
                    onClick={() => {
                      stopAudio()
                      props.onPickAnotherSong()
                    }}
                    className="text-[11px] font-semibold tracking-[0.1em] text-[#F4F5F6]/65 uppercase underline-offset-4 transition hover:text-white hover:underline"
                  >
                    More Songs
                  </button>
                ) : undefined
              }
              extraShareContent={
                <div className="space-y-2.5">
                  {props.onUpdateMeta && (
                    <div className="grid gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        maxLength={20}
                        value={props.toName}
                        onChange={(e) => props.onUpdateMeta?.({ to: e.target.value })}
                        onBlur={() => void ensureShortCardId()}
                        placeholder="To (e.g. Sarah)"
                        aria-label="Recipient name"
                        className="rounded-none border border-white/15 bg-[#1B1E26] px-3 py-2 text-xs text-[#F4F5F6] placeholder:text-[#F4F5F6]/40 focus:border-[#FF6B6B] focus:outline-none"
                      />
                      <input
                        type="text"
                        maxLength={16}
                        value={props.fromName}
                        onChange={(e) => props.onUpdateMeta?.({ from: e.target.value })}
                        onBlur={() => void ensureShortCardId()}
                        placeholder="From (Your name)"
                        aria-label="Sender name"
                        className="rounded-none border border-white/15 bg-[#1B1E26] px-3 py-2 text-xs text-[#F4F5F6] placeholder:text-[#F4F5F6]/40 focus:border-[#FF6B6B] focus:outline-none"
                      />
                      <input
                        type="text"
                        maxLength={48}
                        value={props.wishText}
                        onChange={(e) => props.onUpdateMeta?.({ wish: e.target.value })}
                        onBlur={() => void ensureShortCardId()}
                        placeholder="Short message…"
                        aria-label="Greeting message"
                        className="rounded-none border border-white/15 bg-[#1B1E26] px-3 py-2 text-xs text-[#F4F5F6] placeholder:text-[#F4F5F6]/40 focus:border-[#FF6B6B] focus:outline-none"
                      />
                    </div>
                  )}
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => void handleCopyGiftLink()}
                      className="min-h-9 bg-[#FF6B6B] px-4 py-2 text-[11px] font-bold tracking-[0.12em] text-[#12141A] uppercase transition hover:bg-[#F4F5F6]"
                    >
                      {copiedState === "link"
                        ? "Gift Link Copied!"
                        : shortPending
                          ? "Generating Link…"
                          : "Update & Copy Custom Card Link"}
                    </button>
                  </div>
                </div>
              }
              bundle={buildSongCardShareBundle({
                song,
                to: safeTo,
                from: safeFrom,
                wish: safeWish,
                accuracy: props.accuracy,
                grade,
                maeMs: props.maeMs,
                giftUrl,
              })}
              hash={shortHash}
              renderVerticalPoster={() =>
                renderVerticalSongCardPosterCanvas({
                  song,
                  to: safeTo,
                  from: safeFrom,
                  wish: safeWish,
                  accuracy: props.accuracy,
                  grade,
                  maeMs: props.maeMs,
                  score: props.score,
                  judgments: props.judgments,
                })
              }
              renderLandscapePoster={() =>
                renderSongCardPosterCanvas({
                  song,
                  to: safeTo,
                  from: safeFrom,
                  wish: safeWish,
                  accuracy: props.accuracy,
                  grade,
                  maeMs: props.maeMs,
                  score: props.score,
                  judgments: props.judgments,
                })
              }
              copyLabel="Copy Message"
            />
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2">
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
          </div>
        )}
      </div>
    </div>
  )
}
