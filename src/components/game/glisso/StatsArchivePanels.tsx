"use client"

import { getPastUtcDates } from "./rhythmPatterns"
import { getWeakestSkill } from "./glissoStorage"
import {
  SKILL_LABELS,
  SKILL_TO_FOCUS,
  formatSignedMs,
  type GlissoProfile,
  type SkillCategory,
  type SkillFocus,
} from "./rhythmTypes"

const ORDERED_SKILLS: SkillCategory[] = [
  "quarters",
  "eighths",
  "sixteenths",
  "dotted",
  "triplets",
  "syncopation",
  "rests",
]

/** Displays today and the past 7 UTC days so players can replay any recent Daily 5 archive. */
export function DailyArchivePanel(props: {
  todayUtc: string
  activeDate: string
  profile: GlissoProfile
  onSelectDate: (dateKey: string) => void
}) {
  const days = getPastUtcDates(8, props.todayUtc !== "UTC" ? new Date(`${props.todayUtc}T12:00:00.000Z`) : new Date())

  return (
    <div className="my-auto flex flex-col gap-4 py-2">
      <div className="text-center">
        <p className="text-[11px] font-bold tracking-[0.22em] text-brand uppercase">
          Daily Archive · Past 7 UTC Days
        </p>
        <h2 className="mt-1 text-2xl font-bold text-white">Catch Up on Missed Challenges</h2>
        <p className="mt-1 text-xs text-slate-300">
          Every date uses its deterministic UTC seed. Replay any past Daily 5 to sharpen your sight reading.
        </p>
      </div>

      <div className="mx-auto grid w-full max-w-3xl grid-cols-2 gap-2.5 sm:grid-cols-4">
        {days.map((dateKey, idx) => {
          const entry = props.profile.dailyArchive[dateKey]
          const isToday = idx === 0
          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => props.onSelectDate(dateKey)}
              className={`flex flex-col items-start gap-1 rounded-none border p-3 text-left transition ${
                entry
                  ? "border-emerald-500/40 bg-emerald-500/10 hover:border-emerald-400"
                  : isToday
                    ? "border-[#FF6B6B]/60 bg-[#FF6B6B]/10 hover:border-amber-300"
                    : "border-white/15 bg-[#1B1E26] hover:border-brand"
              }`}
            >
              <div className="flex w-full items-center justify-between text-[11px] font-bold">
                <span className={isToday ? "text-[#FF6B6B]" : "text-slate-300"}>
                  {isToday ? "TODAY" : dateKey.slice(5)}
                </span>
                {entry ? (
                  <span className="rounded bg-[#12141A]/75 px-1.5 py-0.5 text-emerald-300">
                    {entry.grade}
                  </span>
                ) : (
                  <span className="text-slate-500">NEW</span>
                )}
              </div>
              <span className="font-mono text-xs text-slate-400">{dateKey}</span>
              <span className="mt-1 text-xs font-bold text-white">
                {entry
                  ? `${entry.accuracy}%${entry.blindCursor ? " · PURE" : ""}`
                  : isToday
                    ? "Play Today →"
                    : "Play Archive →"}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Shows lifetime progress, Endless best, timing bias, and per-skill accuracy with a weakest-skill drill CTA. */
export function StatsSkillPanel(props: {
  profile: GlissoProfile
  onDrillFocus: (focus: SkillFocus) => void
}) {
  const { profile } = props
  const avgBias =
    profile.totalTimedNotes > 0 ? Math.round(profile.totalDeltaSum / profile.totalTimedNotes) : null
  const weakest = getWeakestSkill(profile)

  return (
    <div className="my-auto flex flex-col gap-4 py-2">
      <div className="mx-auto grid w-full max-w-3xl grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-none border border-white/15 bg-[#1B1E26] p-3">
          <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">Daily Streak</p>
          <p className="mt-1 font-mono text-2xl font-black text-[#FF6B6B]">{profile.streak}</p>
          <p className="text-[11px] text-slate-500">Best: {profile.bestStreak}</p>
        </div>
        <div className="rounded-none border border-white/15 bg-[#1B1E26] p-3">
          <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">Endless Best</p>
          <p className="mt-1 font-mono text-2xl font-black text-emerald-300">
            R{profile.endlessBestRound}
          </p>
          <p className="text-[11px] text-slate-500">Score: {profile.endlessBestScore}</p>
        </div>
        <div className="rounded-none border border-white/15 bg-[#1B1E26] p-3">
          <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">Notes Judged</p>
          <p className="mt-1 font-mono text-2xl font-black text-white">{profile.totalNotes}</p>
          <p className="text-[11px] text-slate-500">
            Offset: {formatSignedMs(profile.audioOffsetMs)}
          </p>
        </div>
        <div className="rounded-none border border-white/15 bg-[#1B1E26] p-3">
          <p className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">Clock Test</p>
          <p className="mt-1 font-mono text-2xl font-black text-sky-300">
            {profile.tempoTestBestScore > 0 ? `${profile.tempoTestBestScore}` : avgBias !== null ? formatSignedMs(avgBias) : "—"}
          </p>
          <p className="text-[11px] text-slate-500">
            {profile.tempoTestBestMae !== null
              ? `Best ±${profile.tempoTestBestMae}ms`
              : avgBias === null
                ? "Try Tempo Test"
                : avgBias < -18
                  ? "Tends early"
                  : avgBias > 18
                    ? "Tends late"
                    : "Centered"}
          </p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl rounded-none border border-white/15 bg-[#1B1E26] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white">Skill Accuracy Breakdown</h3>
          {weakest ? (
            <button
              type="button"
              onClick={() => props.onDrillFocus(SKILL_TO_FOCUS[weakest])}
              className="rounded-none bg-brand px-3 py-1 text-xs font-bold text-slate-950 transition hover:bg-brand-hover"
            >
              Drill Weakest: {SKILL_LABELS[weakest]} →
            </button>
          ) : null}
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {ORDERED_SKILLS.map((cat) => {
            const agg = profile.skills[cat]
            const pct = agg.total > 0 ? Math.round((agg.hitsWeight / agg.total) * 100) : null
            const isWeak = weakest === cat
            return (
              <div key={cat} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className={isWeak ? "font-bold text-[#FF6B6B]" : "font-semibold text-slate-200"}>
                    {SKILL_LABELS[cat]}
                  </span>
                  <span className="font-mono text-slate-400">
                    {pct !== null ? `${pct}% (${agg.total})` : "No data"}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      pct === null
                        ? "w-0"
                        : pct >= 88
                          ? "bg-emerald-400"
                          : pct >= 70
                            ? "bg-[#FF6B6B]"
                            : "bg-rose-400"
                    }`}
                    style={{ width: `${pct ?? 0}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
