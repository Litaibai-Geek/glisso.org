"use client"

import {
  GROOVE_STYLES,
  GROOVE_STYLE_LABELS,
  SOUND_KIT_LABELS,
  formatSignedMs,
  type GlissoProfile,
  type SoundKit,
} from "./rhythmTypes"

type StudioSettingsModalProps = {
  profile: GlissoProfile
  onUpdate: (patch: Partial<GlissoProfile>) => void
  onOpenCalibration: () => void
  onClose: () => void
}

const SOUND_KITS: SoundKit[] = ["woodblock", "piano", "rimshot", "marimba"]

/** Compact Studio Settings drawer keeping the main game stage clean, bold, and arcade-first. */
export function StudioSettingsModal(props: StudioSettingsModalProps) {
  const { profile } = props

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Studio and audio settings"
      onClick={(event) => {
        if (event.target === event.currentTarget) props.onClose()
      }}
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-[#12141A]/90 p-4 pt-6 backdrop-blur-sm sm:items-center sm:pt-4"
    >
      <div className="my-auto max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-4 overflow-y-auto rounded-none border border-white/15 bg-[#1B1E26] p-5 text-white shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold tracking-[0.2em] text-brand uppercase">
              Studio & Audio
            </p>
            <h3 className="mt-0.5 text-xl font-bold">Sound, Backing & Sight-Read</h3>
          </div>
          <button
            type="button"
            onClick={props.onClose}
            className="rounded-none border border-white/15 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:border-slate-500 hover:text-white"
          >
            Done
          </button>
        </div>

        {/* Music Backing Style */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-300">Backing Groove Style</span>
            <button
              type="button"
              onClick={() =>
                props.onUpdate({
                  backingStyle: profile.backingStyle === "groove" ? "click" : "groove",
                })
              }
              className={`rounded px-2 py-0.5 text-[11px] font-bold transition ${
                profile.backingStyle === "groove"
                  ? "bg-purple-500/25 text-purple-200 ring-1 ring-purple-400/50"
                  : "bg-slate-800 text-slate-300"
              }`}
            >
              {profile.backingStyle === "groove" ? "Full Groove ON" : "Click Only"}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {GROOVE_STYLES.map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => props.onUpdate({ grooveStyle: style, backingStyle: "groove" })}
                className={`rounded-none border px-3 py-2 text-xs font-semibold transition ${
                  profile.grooveStyle === style && profile.backingStyle === "groove"
                    ? "border-[#FF6B6B] bg-[#FF6B6B]/20 text-[#FF6B6B]"
                    : "border-white/15 bg-[#12141A]/60 text-slate-300 hover:border-slate-500"
                }`}
              >
                {GROOVE_STYLE_LABELS[style]}
              </button>
            ))}
          </div>
        </div>

        {/* Instrument Kit */}
        <div className="space-y-1.5">
          <span className="block text-xs font-bold text-slate-300">Tap Instrument Kit</span>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {SOUND_KITS.map((kit) => (
              <button
                key={kit}
                type="button"
                onClick={() => props.onUpdate({ soundKit: kit })}
                className={`rounded-none border px-2 py-1.5 text-[11px] font-semibold transition ${
                  profile.soundKit === kit
                    ? "border-slate-200 bg-slate-200 text-slate-950"
                    : "border-white/15 bg-[#12141A]/60 text-slate-300 hover:border-slate-500"
                }`}
              >
                {SOUND_KIT_LABELS[kit]}
              </button>
            ))}
          </div>
        </div>

        {/* Reading & Gameplay Toggles */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={() => props.onUpdate({ melodic: !profile.melodic })}
            className={`rounded-none border px-3 py-2 text-left font-semibold transition ${
              profile.melodic
                ? "border-[#FF6B6B]/60 bg-[#FF6B6B]/15 text-[#FF6B6B]"
                : "border-white/15 bg-[#12141A]/60 text-slate-300"
            }`}
          >
            <span className="block">{profile.melodic ? "Melody Contour" : "Flat Rhythm"}</span>
            <span className="text-[10px] opacity-75">
              {profile.melodic ? "Treble clef + pitch" : "Percussion single line"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => props.onUpdate({ blindCursor: !profile.blindCursor })}
            className={`rounded-none border px-3 py-2 text-left font-semibold transition ${
              profile.blindCursor
                ? "border-sky-400/60 bg-sky-500/15 text-sky-200"
                : "border-white/15 bg-[#12141A]/60 text-slate-300"
            }`}
          >
            <span className="block">{profile.blindCursor ? "Pure Read (Blind)" : "Cursor Guide ON"}</span>
            <span className="text-[10px] opacity-75">
              {profile.blindCursor ? "Playhead hidden" : "Playhead visible"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => props.onUpdate({ holdMode: !profile.holdMode })}
            className={`rounded-none border px-3 py-2 text-left font-semibold transition ${
              profile.holdMode
                ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
                : "border-white/15 bg-[#12141A]/60 text-slate-300"
            }`}
          >
            <span className="block">{profile.holdMode ? "Hold Mode ON" : "Tap Mode"}</span>
            <span className="text-[10px] opacity-75">
              {profile.holdMode ? "Grades sustain length" : "Onset timing only"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => props.onUpdate({ strictTiming: !profile.strictTiming })}
            className={`rounded-none border px-3 py-2 text-left font-semibold transition ${
              profile.strictTiming
                ? "border-rose-400/60 bg-rose-500/15 text-rose-200"
                : "border-emerald-400/50 bg-emerald-500/10 text-emerald-200"
            }`}
          >
            <span className="block">
              {profile.strictTiming ? "Pro Strict (±42ms)" : "Standard (±70ms)"}
            </span>
            <span className="text-[10px] opacity-75">
              {profile.strictTiming ? "Tight studio grading" : "Friendly arcade timing"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => props.onUpdate({ subdivide: !profile.subdivide })}
            className={`rounded-none border px-3 py-2 text-left font-semibold transition ${
              profile.subdivide
                ? "border-[#FF6B6B]/60 bg-[#FF6B6B]/15 text-[#FF6B6B]"
                : "border-white/15 bg-[#12141A]/60 text-slate-300"
            }`}
          >
            <span className="block">{profile.subdivide ? "8th Tick ON" : "8th Tick OFF"}</span>
            <span className="text-[10px] opacity-75">Offbeat subdivision cue</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            props.onClose()
            props.onOpenCalibration()
          }}
          className="flex w-full items-center justify-between rounded-none border border-white/15 bg-[#12141A]/85 px-3.5 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-[#FF6B6B]"
        >
          <span>Bluetooth & Audio Latency Calibration</span>
          <span className="font-mono font-bold text-[#FF6B6B]">
            {formatSignedMs(profile.audioOffsetMs)} →
          </span>
        </button>
      </div>
    </div>
  )
}
