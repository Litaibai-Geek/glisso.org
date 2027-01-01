"use client"

import type { RefObject } from "react"
import { StageEffectsCanvas, type StageEffectsHandle } from "./StageEffectsCanvas"
import {
  JUDGMENT_META,
  getMeterSpec,
  type GhostRivalMark,
  type JudgmentKind,
  type Meter,
  type RhythmEvent,
  type RhythmPattern,
  type TapMark,
} from "./rhythmTypes"

export type TransitionBanner = {
  kicker: string
  title: string
  beatCount: number
  beatTotal: number
  tone: "amber" | "cyan" | "emerald"
}

type StaffNotationProps = {
  pattern: RhythmPattern
  resultsById: Record<string, JudgmentKind>
  tapMarks?: TapMark[]
  rivalMarks?: GhostRivalMark[]
  bullseyeIds?: Set<string>
  shakeNonce?: number
  playheadRef?: RefObject<SVGGElement | null>
  scrollTrackRef?: RefObject<SVGGElement | null>
  effectsRef?: RefObject<StageEffectsHandle | null>
  scrolling?: boolean
  hitFlash?: boolean
  countInBeat: number | null
  countInTotal?: number
  transitionBanner?: TransitionBanner | null
  turnHighlight?: "band" | "player" | null
  activeBeat: number | null
  melodic?: boolean
  holdMode?: boolean
  blindCursor?: boolean
  isDemo?: boolean
  compact?: boolean
  compactViewport?: boolean
  onPadDown?: () => void
  onPadUp?: () => void
}

const VIEW_W = 920
const VIEW_H = 240
const STAFF_LEFT = 104
const STAFF_RIGHT = 886
const STAFF_TOP = 92
const LINE_GAP = 14
const MIDDLE_Y = STAFF_TOP + LINE_GAP * 2
const STEM_HEIGHT = 40
const BEAM_THICKNESS = 4.4
const BEAM_GAP = 7.2
const HEAD_RX = 7
const HEAD_RY = 5.2

const DESKTOP_VIEWBOX = { x: 0, y: 0, w: VIEW_W, h: VIEW_H } as const
const MOBILE_SCROLL_VIEWBOX = { x: 16, y: 12, w: 540, h: 204 } as const
const MOBILE_STATIC_VIEWBOX = { x: 16, y: 18, w: 878, h: 198 } as const

/** Returns the SVG viewBox geometry tailored for desktop or compact mobile portrait viewports. */
export function getStaffViewBox(options: { compactViewport: boolean; scrolling: boolean }): {
  x: number
  y: number
  w: number
  h: number
} {
  if (!options.compactViewport) return DESKTOP_VIEWBOX
  return options.scrolling ? MOBILE_SCROLL_VIEWBOX : MOBILE_STATIC_VIEWBOX
}

/** Fixed horizontal SVG position of the Golden Hit-Line during scrolling playback. */
export const SCROLL_HIT_LINE_X = 210
export const SCROLL_HIT_NORM_X = SCROLL_HIT_LINE_X / VIEW_W

/** Returns normalized X coordinate (0..1) of the Golden Hit-Line for the active viewport viewBox. */
export function getScrollHitNormX(compactViewport: boolean): number {
  const vb = getStaffViewBox({ compactViewport, scrolling: true })
  return (SCROLL_HIT_LINE_X - vb.x) / vb.w
}

/** Returns horizontal scroll scale in SVG units per integer tick for smooth sight-reading. */
export function getScrollPixelsPerTick(meter: Meter): number {
  return meter === "6/8" ? 13.5 : 10.5
}

/** Converts a pattern tick offset into its horizontal SVG coordinate on the rhythm staff. */
export function tickToStaffX(tick: number, totalTicks: number): number {
  const usable = STAFF_RIGHT - STAFF_LEFT - 26
  return STAFF_LEFT + 18 + (tick / totalTicks) * usable
}

function noteCenterY(ev: RhythmEvent, melodic: boolean): number {
  if (!melodic || ev.isRest) return MIDDLE_Y
  return MIDDLE_Y - ev.pitchStep * (LINE_GAP / 2)
}

/** Returns normalized (0..1) SVG coordinates for aligning 60fps canvas particle bursts with a notehead. */
export function getNoteNormCoords(
  ev: RhythmEvent,
  totalTicks: number,
  melodic: boolean,
  viewport?: { compactViewport?: boolean; scrolling?: boolean },
): { normX: number; normY: number } {
  const scrolling = Boolean(viewport?.scrolling)
  const vb = getStaffViewBox({
    compactViewport: Boolean(viewport?.compactViewport),
    scrolling,
  })
  const svgX = scrolling ? SCROLL_HIT_LINE_X : tickToStaffX(ev.startTick, totalTicks)
  return {
    normX: (svgX - vb.x) / vb.w,
    normY: (noteCenterY(ev, melodic) - vb.y) / vb.h,
  }
}

type BeamGroup = {
  events: RhythmEvent[]
  isTriplet: boolean
}

function buildBeamGroups(pattern: RhythmPattern): {
  groups: BeamGroup[]
  beamedIds: Set<string>
} {
  const spec = getMeterSpec(pattern.meter)
  const byGroup = new Map<string, RhythmEvent[]>()

  for (const ev of pattern.events) {
    if (ev.isRest || ev.ticks > 9) continue
    const barStart = ev.bar * pattern.ticksPerBar
    const localTick = ev.startTick - barStart
    const bucket = Math.floor(localTick / spec.ticksPerBeamGroup)
    const key = ev.isTriplet ? `${ev.bar}-t-${bucket}` : `${ev.bar}-n-${bucket}`
    const list = byGroup.get(key) ?? []
    list.push(ev)
    byGroup.set(key, list)
  }

  const groups: BeamGroup[] = []
  const beamedIds = new Set<string>()
  for (const list of byGroup.values()) {
    if (list.length >= 2) {
      groups.push({ events: list, isTriplet: list.some((e) => e.isTriplet) })
      for (const ev of list) beamedIds.add(ev.id)
    }
  }
  return { groups, beamedIds }
}

function renderRestGlyph(props: { event: RhythmEvent; x: number }) {
  const ticks = props.event.ticks
  if (ticks >= 18) {
    return (
      <g>
        <rect x={props.x - 9} y={MIDDLE_Y - 7} width={18} height={7} fill="#1e293b" />
        {props.event.isDotted ? <circle cx={props.x + 14} cy={MIDDLE_Y - 4} r={2.5} fill="#1e293b" /> : null}
      </g>
    )
  }
  if (ticks === 12) {
    return (
      <path
        d={`M ${props.x - 2.5} ${MIDDLE_Y - 18} L ${props.x + 4} ${MIDDLE_Y - 9} L ${props.x - 3} ${MIDDLE_Y - 1} L ${props.x + 4} ${MIDDLE_Y + 9} C ${props.x - 1} ${MIDDLE_Y + 6}, ${props.x - 5} ${MIDDLE_Y + 11}, ${props.x - 1} ${MIDDLE_Y + 17} C ${props.x - 8} ${MIDDLE_Y + 13}, ${props.x - 6} ${MIDDLE_Y + 4}, ${props.x - 1} ${MIDDLE_Y + 6} L ${props.x - 6} ${MIDDLE_Y - 2} L ${props.x + 0.5} ${MIDDLE_Y - 10} Z`}
        fill="#1e293b"
      />
    )
  }
  if (ticks === 6) {
    return (
      <g>
        <circle cx={props.x - 3} cy={MIDDLE_Y - 7} r={3.5} fill="#1e293b" />
        <path
          d={`M ${props.x - 1} ${MIDDLE_Y - 5} C ${props.x + 3} ${MIDDLE_Y - 4}, ${props.x + 6} ${MIDDLE_Y - 8}, ${props.x + 7} ${MIDDLE_Y - 10} L ${props.x - 1} ${MIDDLE_Y + 15}`}
          fill="none"
          stroke="#1e293b"
          strokeWidth={2.5}
          strokeLinecap="round"
        />
      </g>
    )
  }
  return (
    <g>
      <circle cx={props.x - 2.5} cy={MIDDLE_Y - 10} r={3.2} fill="#1e293b" />
      <circle cx={props.x - 5.5} cy={MIDDLE_Y + 1} r={3} fill="#1e293b" />
      <path
        d={`M ${props.x - 0.5} ${MIDDLE_Y - 8} C ${props.x + 3.5} ${MIDDLE_Y - 7}, ${props.x + 6} ${MIDDLE_Y - 11}, ${props.x + 7} ${MIDDLE_Y - 13} L ${props.x - 1.5} ${MIDDLE_Y + 18}`}
        fill="none"
        stroke="#1e293b"
        strokeWidth={2.3}
        strokeLinecap="round"
      />
      <path
        d={`M ${props.x - 3.5} ${MIDDLE_Y + 2.5} C ${props.x + 0.5} ${MIDDLE_Y + 3.5}, ${props.x + 2.5} ${MIDDLE_Y}, ${props.x + 3.5} ${MIDDLE_Y - 2}`}
        fill="none"
        stroke="#1e293b"
        strokeWidth={2.1}
        strokeLinecap="round"
      />
    </g>
  )
}

function renderSingleFlag(props: { stemX: number; stemTopY: number; ticks: number; color: string }) {
  if (props.ticks === 6 || props.ticks === 4) {
    return (
      <path
        d={`M ${props.stemX} ${props.stemTopY} C ${props.stemX + 10} ${props.stemTopY + 5}, ${props.stemX + 13} ${props.stemTopY + 13}, ${props.stemX + 8.5} ${props.stemTopY + 24} C ${props.stemX + 10.5} ${props.stemTopY + 15}, ${props.stemX + 6.5} ${props.stemTopY + 9}, ${props.stemX} ${props.stemTopY + 6} Z`}
        fill={props.color}
      />
    )
  }
  if (props.ticks === 3 || props.ticks === 9) {
    return (
      <g fill={props.color}>
        <path
          d={`M ${props.stemX} ${props.stemTopY} C ${props.stemX + 10} ${props.stemTopY + 4}, ${props.stemX + 12.5} ${props.stemTopY + 11}, ${props.stemX + 8.5} ${props.stemTopY + 19} C ${props.stemX + 9.5} ${props.stemTopY + 12}, ${props.stemX + 6} ${props.stemTopY + 7}, ${props.stemX} ${props.stemTopY + 5} Z`}
        />
        <path
          d={`M ${props.stemX} ${props.stemTopY + 8} C ${props.stemX + 10} ${props.stemTopY + 12}, ${props.stemX + 12.5} ${props.stemTopY + 19}, ${props.stemX + 8.5} ${props.stemTopY + 27} C ${props.stemX + 9.5} ${props.stemTopY + 20}, ${props.stemX + 6} ${props.stemTopY + 15}, ${props.stemX} ${props.stemTopY + 13} Z`}
        />
      </g>
    )
  }
  return null
}

/** Renders an engraved 5-line SVG staff in static full-width mode OR 60fps horizontal scrolling mode with a fixed Golden Hit-Line. */
export function StaffNotation(props: StaffNotationProps) {
  const { pattern, resultsById } = props
  const melodic = Boolean(props.melodic)
  const scrolling = Boolean(props.scrolling)
  const compactViewport = Boolean(props.compactViewport)
  const vb = getStaffViewBox({ compactViewport, scrolling })
  const headRx = compactViewport ? 8.2 : HEAD_RX
  const headRy = compactViewport ? 6.0 : HEAD_RY
  const stemWidth = compactViewport ? 2.6 : 2.1
  const staffLineWidth = compactViewport ? 1.55 : 1.35
  const dotRadius = compactViewport ? 3.1 : 2.5
  const hitLineStrokeWidth = compactViewport
    ? props.hitFlash
      ? 6
      : 4.2
    : props.hitFlash
      ? 5
      : 3.5
  const pxPerTick = getScrollPixelsPerTick(pattern.meter)
  const xForTick = (tick: number) =>
    scrolling ? tick * pxPerTick : tickToStaffX(tick, pattern.totalTicks)

  const spec = getMeterSpec(pattern.meter)
  const { groups, beamedIds } = buildBeamGroups(pattern)
  const lineIndices = [0, 1, 2, 3, 4]
  const pulseIndices = Array.from({ length: pattern.totalBeats }, (_, idx) => idx)
  const initialPlayheadX = tickToStaffX(0, pattern.totalTicks)
  const countInTotal = props.countInTotal ?? spec.countInPulses
  const tapMarks = props.tapMarks ?? []
  const rivalMarks = props.rivalMarks ?? []
  const bullseyeIds = props.bullseyeIds

  const beamTopById = new Map<string, number>()
  const groupRenderData = groups.map((group) => {
    const minY = Math.min(...group.events.map((ev) => noteCenterY(ev, melodic)))
    const beamY = Math.min(MIDDLE_Y - STEM_HEIGHT, minY - 34)
    for (const ev of group.events) {
      beamTopById.set(ev.id, beamY)
    }
    return { group, beamY }
  })

  const borderClass =
    props.turnHighlight === "band"
      ? "border-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.28)]"
      : props.turnHighlight === "player"
        ? "border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.32)]"
        : "border-amber-200/60"

  const renderTrackContents = () => (
    <>
      {/* Pulse grid and barlines */}
      {pulseIndices.map((pulseIdx) => {
        const tick = pulseIdx * spec.ticksPerPulse
        const x = xForTick(tick)
        const pulseInBar = (pulseIdx % spec.pulsesPerBar) + 1
        const isBarStart = pulseInBar === 1 && pulseIdx > 0
        const isActive = props.activeBeat === pulseIdx
        const isStrongCompound =
          pattern.meter === "6/8" && (pulseInBar === 1 || pulseInBar === 4)
        return (
          <g key={`pulse-${pulseIdx}`}>
            {isBarStart ? (
              <line
                x1={x - (scrolling ? 22 : 14)}
                y1={STAFF_TOP}
                x2={x - (scrolling ? 22 : 14)}
                y2={STAFF_TOP + LINE_GAP * 4}
                stroke="#334155"
                strokeWidth={2.2}
              />
            ) : null}
            <line
              x1={x}
              y1={STAFF_TOP - 8}
              x2={x}
              y2={STAFF_TOP + LINE_GAP * 4 + 8}
              stroke={isActive ? (props.isDemo ? "#0284c7" : "#f59e0b") : isStrongCompound ? "#94a3b8" : "#cbd5e1"}
              strokeWidth={isActive ? 2 : 1}
              strokeDasharray={isActive ? undefined : "3 4"}
            />
            <text
              x={x}
              y={STAFF_TOP + LINE_GAP * 4 + 34}
              textAnchor="middle"
              fontSize={isStrongCompound || pulseInBar === 1 ? "13.5" : "12"}
              fontWeight={isActive || isStrongCompound || pulseInBar === 1 ? "800" : "600"}
              fill={isActive ? (props.isDemo ? "#0369a1" : "#b45309") : "#64748b"}
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              {pulseInBar}
            </text>
            {isActive ? (
              <circle
                cx={x}
                cy={STAFF_TOP + LINE_GAP * 4 + 48}
                r={3.5}
                fill={props.isDemo ? "#0284c7" : "#f59e0b"}
              />
            ) : null}
          </g>
        )
      })}

      {/* Optional Hold-mode sustain ribbon */}
      {props.holdMode
        ? pattern.events.map((ev) => {
            if (ev.isRest || ev.tiedFromPrev || ev.sustainTicks < 12) return null
            const x1 = xForTick(ev.startTick)
            const x2 = xForTick(Math.min(pattern.totalTicks, ev.startTick + ev.sustainTicks - 2))
            const cy = noteCenterY(ev, melodic)
            return (
              <rect
                key={`hold-${ev.id}`}
                x={x1}
                y={cy - 4.5}
                width={Math.max(12, x2 - x1)}
                height={9}
                rx={4.5}
                fill="#f59e0b"
                fillOpacity={0.22}
              />
            )
          })
        : null}

      {/* Final double barline (scrolls cleanly in scrolling mode) */}
      <line
        x1={scrolling ? xForTick(pattern.totalTicks) - 7 : STAFF_RIGHT - 7}
        y1={STAFF_TOP}
        x2={scrolling ? xForTick(pattern.totalTicks) - 7 : STAFF_RIGHT - 7}
        y2={STAFF_TOP + LINE_GAP * 4}
        stroke="#0f172a"
        strokeWidth={1.5}
      />
      <line
        x1={scrolling ? xForTick(pattern.totalTicks) : STAFF_RIGHT}
        y1={STAFF_TOP}
        x2={scrolling ? xForTick(pattern.totalTicks) : STAFF_RIGHT}
        y2={STAFF_TOP + LINE_GAP * 4}
        stroke="#0f172a"
        strokeWidth={4.5}
      />

      {/* Beamed eighth, sixteenth & triplet groups */}
      {groupRenderData.map(({ group, beamY }) => {
        const first = group.events[0]
        const last = group.events[group.events.length - 1]
        if (!first || !last) return null
        const xStart = xForTick(first.startTick) + HEAD_RX - 1
        const xEnd = xForTick(last.startTick) + HEAD_RX - 1
        const secondarySegments: Array<{ x1: number; x2: number; key: string }> = []

        for (let i = 0; i < group.events.length; i += 1) {
          const cur = group.events[i]
          if (!cur || cur.ticks !== 3) continue
          const prev = group.events[i - 1]
          const next = group.events[i + 1]
          const cx = xForTick(cur.startTick) + HEAD_RX - 1
          if (next && next.ticks === 3) {
            const nx = xForTick(next.startTick) + HEAD_RX - 1
            secondarySegments.push({ x1: cx, x2: nx, key: `sec-${cur.id}-${next.id}` })
          } else if ((!prev || prev.ticks !== 3) && (!next || next.ticks !== 3)) {
            const stubDir = next ? 1 : -1
            secondarySegments.push({ x1: cx, x2: cx + stubDir * 11, key: `stub-${cur.id}` })
          }
        }

        const midX = (xStart + xEnd) / 2
        return (
          <g key={`beam-${first.id}`}>
            <line
              x1={xStart - 1}
              y1={beamY}
              x2={xEnd + 1}
              y2={beamY}
              stroke="#0f172a"
              strokeWidth={BEAM_THICKNESS}
              strokeLinecap="square"
            />
            {secondarySegments.map((seg) => (
              <line
                key={seg.key}
                x1={seg.x1}
                y1={beamY + BEAM_GAP}
                x2={seg.x2}
                y2={beamY + BEAM_GAP}
                stroke="#0f172a"
                strokeWidth={BEAM_THICKNESS - 0.5}
                strokeLinecap="square"
              />
            ))}
            {group.isTriplet ? (
              <g>
                <path
                  d={`M ${xStart - 4} ${beamY - 6} L ${xStart - 4} ${beamY - 11} L ${midX - 9} ${beamY - 11} M ${midX + 9} ${beamY - 11} L ${xEnd + 4} ${beamY - 11} L ${xEnd + 4} ${beamY - 6}`}
                  fill="none"
                  stroke="#334155"
                  strokeWidth={1.3}
                />
                <text
                  x={midX}
                  y={beamY - 7}
                  textAnchor="middle"
                  fontSize="12.5"
                  fontWeight="800"
                  fill="#0f172a"
                  fontFamily="Georgia, Cambria, serif"
                >
                  3
                </text>
              </g>
            ) : null}
          </g>
        )
      })}

      {/* Curved tie arcs */}
      {pattern.events.map((ev, idx) => {
        if (!ev.tiedToNext) return null
        const next = pattern.events[idx + 1]
        if (!next) return null
        const x1 = xForTick(ev.startTick) + 4
        const x2 = xForTick(next.startTick) - 4
        const y1 = noteCenterY(ev, melodic) + 7
        const y2 = noteCenterY(next, melodic) + 7
        const ctrlY = Math.max(y1, y2) + 15
        return (
          <path
            key={`tie-${ev.id}`}
            d={`M ${x1} ${y1} Q ${(x1 + x2) / 2} ${ctrlY} ${x2} ${y2}`}
            fill="none"
            stroke="#0f172a"
            strokeWidth={2}
            strokeLinecap="round"
          />
        )
      })}

      {/* Notes, ledger lines, accidentals, and rests */}
      {pattern.events.map((ev) => {
        const x = xForTick(ev.startTick)
        if (ev.isRest) {
          return <g key={ev.id}>{renderRestGlyph({ event: ev, x })}</g>
        }
        const cy = noteCenterY(ev, melodic)
        const judgment = resultsById[ev.id]
        const color = ev.tiedFromPrev
          ? "#475569"
          : judgment
            ? JUDGMENT_META[judgment].stroke
            : "#0f172a"
        const isHollow = ev.ticks >= 24
        const stemX = x + headRx - 1
        const stemTopY = beamTopById.get(ev.id) ?? cy - STEM_HEIGHT
        const isBeamed = beamedIds.has(ev.id)
        return (
          <g key={ev.id}>
            {judgment && !ev.tiedFromPrev ? (
              <>
                <circle
                  cx={x}
                  cy={cy}
                  r={13}
                  fill={color}
                  fillOpacity={0.18}
                  stroke={color}
                  strokeWidth={1.6}
                  strokeOpacity={0.65}
                />
                {bullseyeIds?.has(ev.id) ? (
                  <circle
                    cx={x}
                    cy={cy}
                    r={19}
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeOpacity={0.9}
                  />
                ) : null}
              </>
            ) : null}
            <line
              x1={stemX}
              y1={cy - 1}
              x2={stemX}
              y2={stemTopY}
              stroke={color}
              strokeWidth={stemWidth}
              strokeLinecap="round"
            />
            {!isBeamed ? renderSingleFlag({ stemX, stemTopY, ticks: ev.ticks, color }) : null}
            {melodic && ev.pitchStep <= -6
              ? Array.from(
                  { length: Math.floor((Math.abs(ev.pitchStep) - 4) / 2) },
                  (_, i) => -6 - i * 2,
                ).map((lStep) => {
                  const ly = MIDDLE_Y - lStep * (LINE_GAP / 2)
                  return (
                    <line
                      key={`ld-${ev.id}-${lStep}`}
                      x1={x - headRx - 4}
                      y1={ly}
                      x2={x + headRx + 4}
                      y2={ly}
                      stroke="#334155"
                      strokeWidth={staffLineWidth}
                    />
                  )
                })
              : null}
            {melodic && ev.pitchStep >= 6
              ? Array.from(
                  { length: Math.floor((ev.pitchStep - 4) / 2) },
                  (_, i) => 6 + i * 2,
                ).map((lStep) => {
                  const ly = MIDDLE_Y - lStep * (LINE_GAP / 2)
                  return (
                    <line
                      key={`lu-${ev.id}-${lStep}`}
                      x1={x - headRx - 4}
                      y1={ly}
                      x2={x + headRx + 4}
                      y2={ly}
                      stroke="#334155"
                      strokeWidth={staffLineWidth}
                    />
                  )
                })
              : null}
            {melodic && ev.accidental ? (
              <text
                x={x - headRx - 7}
                y={cy + 5}
                textAnchor="middle"
                fontSize="15"
                fontWeight="700"
                fill={color}
                fontFamily="Georgia, 'Times New Roman', serif"
              >
                {ev.accidental === "#" ? "♯" : "♭"}
              </text>
            ) : null}
            <ellipse
              cx={x}
              cy={cy}
              rx={headRx}
              ry={headRy}
              transform={`rotate(-18 ${x} ${cy})`}
              fill={isHollow ? "#faf6ee" : color}
              stroke={color}
              strokeWidth={isHollow ? 2.6 : 0.8}
            />
            {ev.isDotted ? <circle cx={x + headRx + 5.5} cy={cy - 3.5} r={dotRadius} fill={color} /> : null}
          </g>
        )
      })}

      {/* Ghost Duel rival markers */}
      {rivalMarks.map((mark) => {
        const clampedTick = Math.max(0, Math.min(pattern.totalTicks, mark.tick))
        const rx = xForTick(clampedTick)
        return (
          <g key={`rival-${mark.id}`}>
            <polygon
              points={`${rx},6 ${rx + 4.2},12 ${rx},18 ${rx - 4.2},12`}
              fill={mark.deltaMs === null ? "#cbd5e1" : "#9333ea"}
              fillOpacity={0.9}
              stroke="#ffffff"
              strokeWidth={0.8}
            />
          </g>
        )
      })}

      {/* Player ghost tap comparison diamonds */}
      {tapMarks.map((mark) => {
        const clampedTick = Math.max(-8, Math.min(pattern.totalTicks + 8, mark.tick))
        const tx = xForTick(clampedTick)
        const fill = mark.isStray ? "#e11d48" : JUDGMENT_META[mark.judgment].stroke
        return (
          <g key={`tap-${mark.id}`}>
            <line x1={tx} y1={16} x2={tx} y2={32} stroke={fill} strokeWidth={mark.isStray ? 2 : 1.7} strokeOpacity={0.85} />
            <polygon points={`${tx},14 ${tx + 4},21 ${tx},28 ${tx - 4},21`} fill={fill} fillOpacity={0.92} />
          </g>
        )
      })}
    </>
  )

  return (
    <div
      key={props.shakeNonce ? `shake-${props.shakeNonce}` : undefined}
      style={{ WebkitTouchCallout: "none" }}
      className={`relative w-full select-none overflow-hidden rounded-none border-x-0 border-y border-white/25 bg-[#faf6ee] shadow-inner transition sm:border-x ${borderClass} ${
        props.onPadDown ? "touch-none " : ""
      }${
        props.compact ? "px-0 py-0.5 sm:px-2 sm:py-1" : "px-0 py-0.5 sm:px-3 sm:py-1.5"
      } ${props.shakeNonce ? "glisso-shake" : ""}`}
      onPointerDown={
        props.onPadDown
          ? (event) => {
              event.preventDefault()
              props.onPadDown?.()
            }
          : undefined
      }
      onPointerUp={
        props.onPadUp
          ? (event) => {
              event.preventDefault()
              props.onPadUp?.()
            }
          : undefined
      }
      onPointerCancel={props.onPadUp}
    >
      <svg
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        style={{ aspectRatio: `${vb.w} / ${vb.h}` }}
        className="block h-auto w-full touch-none"
        role="img"
        aria-label={`Rhythm sight reading staff for ${pattern.title} in ${pattern.meter} time at ${pattern.bpm} BPM`}
      >
        <defs>
          <linearGradient id="glissoPlayheadGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={props.isDemo ? "#0284c7" : "#f59e0b"} stopOpacity="0.98" />
            <stop offset="100%" stopColor={props.isDemo ? "#0369a1" : "#d97706"} stopOpacity="0.72" />
          </linearGradient>
          <clipPath id="glissoScrollClip">
            <rect x={108} y={0} width={VIEW_W - 134} height={VIEW_H} />
          </clipPath>
        </defs>

        {/* Top ghost-tap comparison rail */}
        <line
          x1={STAFF_LEFT + 14}
          y1={24}
          x2={STAFF_RIGHT - 8}
          y2={24}
          stroke="#e2e8f0"
          strokeWidth={1.5}
          strokeDasharray="2 4"
        />

        {/* Five continuous engraved staff lines */}
        {lineIndices.map((idx) => {
          const y = STAFF_TOP + idx * LINE_GAP
          return (
            <line
              key={`line-${idx}`}
              x1={26}
              y1={y}
              x2={STAFF_RIGHT}
              y2={y}
              stroke="#334155"
              strokeWidth={staffLineWidth}
            />
          )
        })}

        {/* Main track: either smoothly scrolling left into the Golden Hit-Line, or static full-width */}
        {scrolling ? (
          <>
            <g clipPath="url(#glissoScrollClip)">
              <g ref={props.scrollTrackRef} transform={`translate(${SCROLL_HIT_LINE_X}, 0)`}>
                {renderTrackContents()}
              </g>
            </g>

            {/* Fixed Golden Hit-Line target */}
            <g pointerEvents="none">
              <rect
                x={SCROLL_HIT_LINE_X - 15}
                y={STAFF_TOP - 46}
                width={30}
                height={LINE_GAP * 4 + 78}
                rx={12}
                fill={props.hitFlash ? "#fbbf24" : props.isDemo ? "#0284c7" : "#f59e0b"}
                fillOpacity={props.hitFlash ? 0.34 : 0.14}
              />
              <line
                x1={SCROLL_HIT_LINE_X}
                y1={STAFF_TOP - 52}
                x2={SCROLL_HIT_LINE_X}
                y2={STAFF_TOP + LINE_GAP * 4 + 34}
                stroke="url(#glissoPlayheadGrad)"
                strokeWidth={hitLineStrokeWidth}
                strokeLinecap="round"
              />
              <polygon
                points={`${SCROLL_HIT_LINE_X - 7},${STAFF_TOP - 58} ${SCROLL_HIT_LINE_X + 7},${STAFF_TOP - 58} ${SCROLL_HIT_LINE_X},${STAFF_TOP - 48}`}
                fill={props.isDemo ? "#0369a1" : "#d97706"}
              />
              <polygon
                points={`${SCROLL_HIT_LINE_X},${STAFF_TOP + LINE_GAP * 4 + 30} ${SCROLL_HIT_LINE_X + 6},${STAFF_TOP + LINE_GAP * 4 + 36} ${SCROLL_HIT_LINE_X},${STAFF_TOP + LINE_GAP * 4 + 42} ${SCROLL_HIT_LINE_X - 6},${STAFF_TOP + LINE_GAP * 4 + 36}`}
                fill={props.isDemo ? "#0369a1" : "#d97706"}
              />
            </g>
          </>
        ) : (
          <>
            {props.playheadRef ? (
              <g
                ref={props.playheadRef}
                transform={`translate(${initialPlayheadX}, 0)`}
                opacity={0}
                style={{ visibility: props.blindCursor && !props.isDemo ? "hidden" : "visible" }}
              >
                <rect
                  x={-8}
                  y={STAFF_TOP - 46}
                  width={16}
                  height={LINE_GAP * 4 + 74}
                  rx={8}
                  fill={props.isDemo ? "#0284c7" : "#f59e0b"}
                  fillOpacity={0.16}
                />
                <line
                  x1={0}
                  y1={STAFF_TOP - 50}
                  x2={0}
                  y2={STAFF_TOP + LINE_GAP * 4 + 28}
                  stroke="url(#glissoPlayheadGrad)"
                  strokeWidth={3.2}
                  strokeLinecap="round"
                />
                <polygon
                  points={`-6,${STAFF_TOP - 54} 6,${STAFF_TOP - 54} 0,${STAFF_TOP - 45}`}
                  fill={props.isDemo ? "#0369a1" : "#d97706"}
                />
              </g>
            ) : null}
            {renderTrackContents()}
          </>
        )}

        {/* Fixed Clef & Time Signature mask so scrolled notes vanish cleanly */}
        <rect x={0} y={0} width={108} height={VIEW_H} fill="#faf6ee" />
        {lineIndices.map((idx) => {
          const y = STAFF_TOP + idx * LINE_GAP
          return (
            <line key={`fline-${idx}`} x1={26} y1={y} x2={108} y2={y} stroke="#334155" strokeWidth={1.35} />
          )
        })}
        <line x1={26} y1={STAFF_TOP} x2={26} y2={STAFF_TOP + LINE_GAP * 4} stroke="#0f172a" strokeWidth={2.5} />
        {melodic ? (
          <text
            x={47}
            y={STAFF_TOP + LINE_GAP * 3 + 12}
            textAnchor="middle"
            fontSize="66"
            fill="#0f172a"
            fontFamily="Georgia, 'Times New Roman', serif"
          >
            𝄞
          </text>
        ) : (
          <g>
            <rect x={39} y={STAFF_TOP + LINE_GAP} width={5.5} height={LINE_GAP * 2} rx={1} fill="#0f172a" />
            <rect x={49} y={STAFF_TOP + LINE_GAP} width={5.5} height={LINE_GAP * 2} rx={1} fill="#0f172a" />
          </g>
        )}
        <text
          x={78}
          y={STAFF_TOP + LINE_GAP * 2 - 4}
          textAnchor="middle"
          fontSize="30"
          fontWeight="800"
          fill="#0f172a"
          fontFamily="Georgia, Cambria, serif"
        >
          {spec.numerator}
        </text>
        <text
          x={78}
          y={STAFF_TOP + LINE_GAP * 4 - 4}
          textAnchor="middle"
          fontSize="30"
          fontWeight="800"
          fill="#0f172a"
          fontFamily="Georgia, Cambria, serif"
        >
          {spec.denominator}
        </text>
        {tapMarks.length > 0 || rivalMarks.length > 0 ? (
          <text
            x={32}
            y={28}
            fontSize="9.5"
            fontWeight="700"
            fill={rivalMarks.length > 0 ? "#7e22ce" : "#94a3b8"}
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            {rivalMarks.length > 0 ? "DUEL" : "TAPS"}
          </text>
        ) : null}
      </svg>

      {/* 60fps particle burst, shockwave & equalizer overlay */}
      {props.effectsRef ? <StageEffectsCanvas ref={props.effectsRef} /> : null}

      {/* Non-blocking top transition / count-in pill so players can sight-read ahead during drum fills */}
      {props.transitionBanner ? (
        <div className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 sm:top-2">
          <div
            className={`flex items-center gap-2 whitespace-nowrap rounded-full border px-2.5 py-1 shadow-xl backdrop-blur-sm sm:gap-3 sm:px-4 sm:py-1.5 ${
              props.transitionBanner.tone === "cyan"
                ? "border-sky-400/70 bg-slate-950/90 text-sky-100"
                : props.transitionBanner.tone === "emerald"
                  ? "border-emerald-400/70 bg-slate-950/90 text-emerald-100"
                  : "border-amber-400/70 bg-slate-950/90 text-amber-100"
            }`}
          >
            <span className="text-[9.5px] font-black tracking-[0.14em] uppercase opacity-90 sm:text-[10px] sm:tracking-[0.18em]">
              {props.transitionBanner.kicker}
            </span>
            <span className="max-w-[140px] truncate text-[11px] font-bold text-white sm:max-w-none sm:text-xs">{props.transitionBanner.title}</span>
            <div className="flex gap-1 sm:gap-1.5">
              {Array.from({ length: props.transitionBanner.beatTotal }, (_, idx) => idx + 1).map((num) => (
                <span
                  key={num}
                  className={`h-2 w-2 rounded-full transition sm:h-2.5 sm:w-2.5 ${
                    num <= props.transitionBanner!.beatCount
                      ? "scale-110 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]"
                      : "bg-slate-600"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      ) : props.countInBeat !== null ? (
        <div className="pointer-events-none absolute top-1.5 left-1/2 -translate-x-1/2 sm:top-2">
          <div className="flex items-center gap-2 whitespace-nowrap rounded-full border border-amber-400/70 bg-slate-950/90 px-2.5 py-1 shadow-xl backdrop-blur-sm sm:gap-3 sm:px-4 sm:py-1.5">
            <span className="text-[9.5px] font-black tracking-[0.14em] text-amber-300 uppercase sm:text-[10px] sm:tracking-[0.18em]">
              {props.isDemo ? "Listen" : props.blindCursor ? "Pure Read" : "Count In"}
            </span>
            <span className="font-mono text-xs font-black text-white sm:text-sm">
              {props.countInBeat}/{countInTotal}
            </span>
            <div className="flex gap-1 sm:gap-1.5">
              {Array.from({ length: countInTotal }, (_, idx) => idx + 1).map((beatNum) => (
                <span
                  key={beatNum}
                  className={`h-2 w-2 rounded-full transition sm:h-2.5 sm:w-2.5 ${
                    beatNum <= (props.countInBeat ?? 0)
                      ? "scale-110 bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]"
                      : "bg-slate-600"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
