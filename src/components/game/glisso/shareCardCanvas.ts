import {
  JUDGMENT_META,
  computeAccuracy,
  computeAvgDeltaMs,
  computeMaeMs,
  formatSignedMs,
  getDailyIssueNumber,
  getMusicianRank,
  gradeFromAccuracy,
  type JudgmentKind,
  type SongDefinition,
  type StageSummary,
  type TempoTestResult,
} from "./rhythmTypes"
import { SONG_THEME_META } from "./songLibrary"

const W = 1200
const H = 675

function drawStudioBackdrop(ctx: CanvasRenderingContext2D, accentHex: string) {
  ctx.fillStyle = "#0b1120"
  ctx.fillRect(0, 0, W, H)

  const glow = ctx.createRadialGradient(W * 0.85, H * 0.12, 30, W * 0.85, H * 0.12, 540)
  glow.addColorStop(0, `${accentHex}44`)
  glow.addColorStop(0.55, `${accentHex}12`)
  glow.addColorStop(1, "rgba(11,17,32,0)")
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  const cardGrad = ctx.createLinearGradient(0, 0, W, H)
  cardGrad.addColorStop(0, "rgba(30,41,59,0.55)")
  cardGrad.addColorStop(1, "rgba(15,23,42,0.88)")
  ctx.fillStyle = cardGrad
  roundRectPath(ctx, 42, 42, W - 84, H - 84, 28)
  ctx.fill()
  ctx.strokeStyle = "rgba(148,163,184,0.22)"
  ctx.lineWidth = 2
  ctx.stroke()
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawFooter(ctx: CanvasRenderingContext2D) {
  ctx.strokeStyle = "rgba(148,163,184,0.18)"
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(86, H - 102)
  ctx.lineTo(W - 86, H - 102)
  ctx.stroke()

  ctx.fillStyle = "#fbbf24"
  ctx.font = "700 22px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.textAlign = "left"
  ctx.fillText("glisso.org", 86, H - 68)

  ctx.fillStyle = "#94a3b8"
  ctx.font = "500 18px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.textAlign = "right"
  ctx.fillText("Daily Rhythm Sight Reading · Zero Login · Free in Browser", W - 86, H - 68)
}

/** Renders a 1200×675 studio-grade Daily 5 scorecard poster onto an HTML5 canvas. */
export function renderDailyPosterCanvas(options: {
  dateLabel: string
  summaries: StageSummary[]
  streak: number
}): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")
  if (!ctx) return canvas

  const allResults = options.summaries.flatMap((s) => s.results)
  const totalStray = options.summaries.reduce((sum, s) => sum + s.strayTaps, 0)
  const accuracy = computeAccuracy(allResults, totalStray)
  const avgDelta = computeAvgDeltaMs(allResults)
  const maeMs = computeMaeMs(allResults)
  const grade = gradeFromAccuracy(accuracy)
  const rank = getMusicianRank({ accuracy, maeMs, avgDeltaMs: avgDelta })
  const issue = getDailyIssueNumber(options.dateLabel)
  const allPure = options.summaries.every((s) => s.blindCursor)

  drawStudioBackdrop(ctx, rank.accentHex)

  // Header kicker
  ctx.fillStyle = "#fbbf24"
  ctx.font = "700 20px ui-monospace, SFMono-Regular, monospace"
  ctx.textAlign = "left"
  ctx.fillText(
    `GLISSO DAILY #${issue}  ·  ${options.dateLabel} (UTC)${allPure ? "  ·  PURE READ" : ""}`,
    86,
    112,
  )

  // Main rank title
  ctx.fillStyle = rank.accentHex
  ctx.font = "900 44px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText(rank.title, 86, 174)

  ctx.fillStyle = "#cbd5e1"
  ctx.font = "500 22px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText(rank.tagline, 86, 210)

  // Right hero score + grade
  ctx.textAlign = "right"
  ctx.fillStyle = "#f8fafc"
  ctx.font = "900 84px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(`${accuracy}%`, W - 186, 178)

  ctx.fillStyle = rank.accentHex
  roundRectPath(ctx, W - 164, 108, 78, 78, 16)
  ctx.fill()
  ctx.fillStyle = "#0b1120"
  ctx.font = "900 48px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.textAlign = "center"
  ctx.fillText(grade, W - 125, 164)

  // Stats pill row
  ctx.textAlign = "left"
  const metrics = [
    `Precision: ${maeMs !== null ? `±${maeMs}ms` : "—"}`,
    `Avg Bias: ${avgDelta !== null ? formatSignedMs(avgDelta) : "—"}`,
    `Streak: ${options.streak} day${options.streak === 1 ? "" : "s"}`,
  ]
  let pillX = 86
  ctx.font = "700 18px ui-monospace, SFMono-Regular, monospace"
  for (const label of metrics) {
    const pw = ctx.measureText(label).width + 34
    ctx.fillStyle = "rgba(15,23,42,0.85)"
    roundRectPath(ctx, pillX, 238, pw, 40, 10)
    ctx.fill()
    ctx.strokeStyle = "rgba(148,163,184,0.28)"
    ctx.lineWidth = 1.2
    ctx.stroke()
    ctx.fillStyle = "#e2e8f0"
    ctx.fillText(label, pillX + 17, 264)
    pillX += pw + 14
  }

  // Five color-coded stage rows
  let rowY = 312
  for (let i = 0; i < options.summaries.length; i += 1) {
    const s = options.summaries[i]
    if (!s) continue
    ctx.fillStyle = "rgba(15,23,42,0.7)"
    roundRectPath(ctx, 86, rowY, W - 172, 42, 10)
    ctx.fill()

    ctx.fillStyle = "#fbbf24"
    ctx.font = "700 17px ui-monospace, SFMono-Regular, monospace"
    ctx.textAlign = "left"
    ctx.fillText(`#${i + 1}  ${s.meter}  ${s.bpm} BPM`, 108, rowY + 27)

    let bx = 304
    const maxBlocks = Math.min(20, s.results.length)
    for (let j = 0; j < maxBlocks; j += 1) {
      const r = s.results[j]
      if (!r) continue
      ctx.fillStyle = JUDGMENT_META[r.judgment].stroke
      roundRectPath(ctx, bx, rowY + 11, 22, 20, 4)
      ctx.fill()
      bx += 28
    }

    ctx.fillStyle = "#f8fafc"
    ctx.font = "800 18px ui-monospace, SFMono-Regular, monospace"
    ctx.textAlign = "right"
    ctx.fillText(`${s.accuracy}%`, W - 108, rowY + 27)
    rowY += 50
  }

  drawFooter(ctx)
  return canvas
}

/** Renders a 1200×675 "Rushing or Dragging?" blind tempo drift test poster onto an HTML5 canvas. */
export function renderTempoTestPosterCanvas(result: TempoTestResult): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")
  if (!ctx) return canvas

  drawStudioBackdrop(ctx, result.verdictAccent)

  ctx.fillStyle = "#fbbf24"
  ctx.font = "700 20px ui-monospace, SFMono-Regular, monospace"
  ctx.textAlign = "left"
  ctx.fillText(`GLISSO  ·  RUSHING OR DRAGGING?  ·  ${result.bpm} BPM BLIND TEST`, 86, 112)

  ctx.fillStyle = result.verdictAccent
  ctx.font = "900 50px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText(result.verdictTitle, 86, 176)

  ctx.fillStyle = "#cbd5e1"
  ctx.font = "500 22px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText(result.verdictTagline, 86, 212)

  // Right score
  ctx.textAlign = "right"
  ctx.fillStyle = "#f8fafc"
  ctx.font = "900 84px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(`${result.score}`, W - 150, 178)
  ctx.fillStyle = "#94a3b8"
  ctx.font = "700 28px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText("/100", W - 86, 178)

  // Drift graph box
  const gx = 86
  const gy = 262
  const gw = W - 172
  const gh = 264
  ctx.fillStyle = "rgba(15,23,42,0.86)"
  roundRectPath(ctx, gx, gy, gw, gh, 18)
  ctx.fill()
  ctx.strokeStyle = "rgba(148,163,184,0.22)"
  ctx.lineWidth = 1.5
  ctx.stroke()

  const midY = gy + gh / 2
  const maxAbs = 120
  const bandHalf = (15 / maxAbs) * (gh / 2 - 28)
  ctx.fillStyle = "rgba(16,185,129,0.16)"
  ctx.fillRect(gx + 60, midY - bandHalf, gw - 100, bandHalf * 2)

  ctx.strokeStyle = "rgba(255,255,255,0.45)"
  ctx.setLineDash([6, 6])
  ctx.beginPath()
  ctx.moveTo(gx + 60, midY)
  ctx.lineTo(gx + gw - 40, midY)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = "#94a3b8"
  ctx.font = "600 14px ui-monospace, SFMono-Regular, monospace"
  ctx.textAlign = "left"
  ctx.fillText("LATE +120ms", gx + 14, gy + 28)
  ctx.fillText("0ms", gx + 20, midY + 5)
  ctx.fillText("RUSH -120ms", gx + 14, gy + gh - 16)

  const plotPoints = result.samples.map((s, idx) => {
    const px = gx + 100 + (idx / Math.max(1, result.samples.length - 1)) * (gw - 160)
    const clamped = s.deltaMs === null ? 0 : Math.max(-maxAbs, Math.min(maxAbs, s.deltaMs))
    const py = midY - (clamped / maxAbs) * (gh / 2 - 28)
    return { px, py, sample: s }
  })

  ctx.strokeStyle = result.verdictAccent
  ctx.lineWidth = 4
  ctx.beginPath()
  let started = false
  for (const pt of plotPoints) {
    if (pt.sample.deltaMs === null) continue
    if (!started) {
      ctx.moveTo(pt.px, pt.py)
      started = true
    } else {
      ctx.lineTo(pt.px, pt.py)
    }
  }
  ctx.stroke()

  for (const pt of plotPoints) {
    ctx.beginPath()
    ctx.arc(pt.px, pt.py, pt.sample.deltaMs === null ? 6 : 9, 0, Math.PI * 2)
    ctx.fillStyle = pt.sample.deltaMs === null ? "#f43f5e" : result.verdictAccent
    ctx.fill()
    ctx.strokeStyle = "#0b1120"
    ctx.lineWidth = 2.5
    ctx.stroke()

    ctx.fillStyle = "#cbd5e1"
    ctx.font = "700 14px ui-monospace, SFMono-Regular, monospace"
    ctx.textAlign = "center"
    ctx.fillText(
      pt.sample.deltaMs === null ? "X" : formatSignedMs(pt.sample.deltaMs),
      pt.px,
      pt.py - 16,
    )
    ctx.fillStyle = "#64748b"
    ctx.fillText(`B${pt.sample.beatIndex + 1}`, pt.px, gy + gh - 12)
  }

  // Metrics text above footer
  ctx.fillStyle = "#e2e8f0"
  ctx.font = "700 22px ui-monospace, SFMono-Regular, monospace"
  ctx.textAlign = "left"
  ctx.fillText(`Precision: ±${result.maeMs}ms`, 86, H - 122)
  ctx.textAlign = "right"
  ctx.fillText(`Mean Drift: ${formatSignedMs(result.meanDriftMs)}`, W - 86, H - 122)

  drawFooter(ctx)
  return canvas
}

/** Renders a 1200×675 festive/classical Musical Greeting Card PNG poster for a played song. */
export function renderSongCardPosterCanvas(options: {
  song: SongDefinition
  to: string
  from: string
  wish: string
  accuracy: number
  grade: string
  maeMs: number
  score: number
  judgments: JudgmentKind[]
}): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")
  if (!ctx) return canvas

  const theme = SONG_THEME_META[options.song.theme]
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, theme.bgFrom)
  bg.addColorStop(1, theme.bgTo)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Soft glowing spotlight
  const glow = ctx.createRadialGradient(W * 0.82, H * 0.16, 20, W * 0.82, H * 0.16, 560)
  glow.addColorStop(0, `${theme.accent}48`)
  glow.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // Subtle decorative confetti / stars
  const dotColors = [theme.accent, "#fde68a", "#ffffff", "#fda4af", "#93c5fd"]
  for (let i = 0; i < 36; i += 1) {
    const px = ((i * 197 + 43) % (W - 80)) + 40
    const py = ((i * 131 + 29) % (H - 120)) + 30
    ctx.globalAlpha = 0.18 + (i % 3) * 0.1
    ctx.fillStyle = dotColors[i % dotColors.length] ?? theme.accent
    ctx.beginPath()
    ctx.arc(px, py, 2 + (i % 4) * 1.4, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  // Inner greeting card frame
  ctx.fillStyle = "rgba(15,23,42,0.52)"
  roundRectPath(ctx, 48, 48, W - 96, H - 96, 30)
  ctx.fill()
  ctx.strokeStyle = `${theme.accent}80`
  ctx.lineWidth = 2.5
  ctx.stroke()

  // Occasion header
  ctx.fillStyle = theme.accent
  ctx.font = "800 21px ui-monospace, SFMono-Regular, monospace"
  ctx.textAlign = "left"
  ctx.fillText(
    `${options.song.emoji}  ${theme.label.toUpperCase()}  ·  FOR ${options.to.toUpperCase()}`,
    92,
    118,
  )

  // Song title
  ctx.fillStyle = "#f8fafc"
  ctx.font = "900 54px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText(options.song.title, 92, 192)

  ctx.fillStyle = "#cbd5e1"
  ctx.font = "500 22px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText(`${options.song.composer} · ${options.song.meter} · ${options.song.bpm} BPM`, 92, 232)

  // Wish quote box
  if (options.wish) {
    ctx.fillStyle = "rgba(255,255,255,0.06)"
    roundRectPath(ctx, 92, 266, W - 184, 92, 18)
    ctx.fill()
    ctx.strokeStyle = `${theme.accent}44`
    ctx.lineWidth = 1.5
    ctx.stroke()

    ctx.fillStyle = "#fef3c7"
    ctx.font = "italic 600 28px Georgia, Cambria, serif"
    ctx.fillText(`“${options.wish.slice(0, 48)}”`, 122, 322)
  }

  // Performer + metrics row
  ctx.fillStyle = "#e2e8f0"
  ctx.font = "700 24px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText(`Performed live by ${options.from}`, 92, 416)

  ctx.textAlign = "right"
  ctx.fillStyle = "#f8fafc"
  ctx.font = "900 68px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(`${options.accuracy}%`, W - 186, 430)

  ctx.fillStyle = theme.accent
  roundRectPath(ctx, W - 166, 368, 74, 74, 16)
  ctx.fill()
  ctx.fillStyle = "#0b1120"
  ctx.font = "900 44px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.textAlign = "center"
  ctx.fillText(options.grade, W - 129, 421)

  // Note accuracy ribbon
  ctx.textAlign = "left"
  const ribbonW = W - 184
  const count = Math.max(1, options.judgments.length)
  const cellW = Math.max(8, Math.floor((ribbonW - (count - 1) * 4) / count))
  let rx = 92
  for (let i = 0; i < Math.min(options.judgments.length, 44); i += 1) {
    const j = options.judgments[i] ?? "miss"
    ctx.fillStyle = JUDGMENT_META[j].stroke
    roundRectPath(ctx, rx, 468, Math.min(28, cellW), 26, 5)
    ctx.fill()
    rx += Math.min(28, cellW) + 4
    if (rx > W - 110) break
  }

  ctx.fillStyle = "#94a3b8"
  ctx.font = "600 18px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(
    `Precision ±${options.maeMs}ms  ·  Score ${options.score.toLocaleString()} pts  ·  Tap link to hear live playback`,
    92,
    530,
  )

  drawFooter(ctx)
  return canvas
}

export const POSTER_VERTICAL_W = 1080
export const POSTER_VERTICAL_H = 1920

function drawVerticalBackdrop(
  ctx: CanvasRenderingContext2D,
  accentHex: string,
  options?: { bgFrom?: string; bgTo?: string; showGrid?: boolean },
) {
  const vw = POSTER_VERTICAL_W
  const vh = POSTER_VERTICAL_H
  if (options?.bgFrom && options?.bgTo) {
    const grad = ctx.createLinearGradient(0, 0, vw, vh)
    grad.addColorStop(0, options.bgFrom)
    grad.addColorStop(1, options.bgTo)
    ctx.fillStyle = grad
  } else {
    ctx.fillStyle = "#12141A"
  }
  ctx.fillRect(0, 0, vw, vh)

  if (options?.showGrid !== false) {
    ctx.strokeStyle = "rgba(244,245,246,0.05)"
    ctx.lineWidth = 1.5
    for (let x = 0; x <= vw; x += 72) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, vh)
      ctx.stroke()
    }
    for (let y = 0; y <= vh; y += 72) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(vw, y)
      ctx.stroke()
    }
  }

  const topGlow = ctx.createRadialGradient(vw * 0.5, 360, 40, vw * 0.5, 360, 620)
  topGlow.addColorStop(0, `${accentHex}3d`)
  topGlow.addColorStop(0.55, `${accentHex}10`)
  topGlow.addColorStop(1, "rgba(18,20,26,0)")
  ctx.fillStyle = topGlow
  ctx.fillRect(0, 0, vw, vh)

  // Sharp industrial card frame respecting TikTok/Reels safe zones (top ~175px, bottom ~240px).
  ctx.fillStyle = "rgba(27,30,38,0.88)"
  ctx.fillRect(64, 172, vw - 128, vh - 416)
  ctx.strokeStyle = "rgba(244,245,246,0.18)"
  ctx.lineWidth = 2.5
  ctx.strokeRect(64, 172, vw - 128, vh - 416)

  // Top accent bar
  ctx.fillStyle = accentHex
  ctx.fillRect(64, 172, vw - 128, 12)
}

function drawVerticalBrandHeader(ctx: CanvasRenderingContext2D, kicker: string, accentHex: string) {
  const vw = POSTER_VERTICAL_W
  // Brand circle icon matching header logo
  ctx.strokeStyle = "#F4F5F6"
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.arc(124, 248, 22, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = "#F4F5F6"
  ctx.fillRect(114, 246, 20, 4)

  ctx.fillStyle = "#F4F5F6"
  ctx.font = "800 32px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.textAlign = "left"
  ctx.fillText("GLISSO", 164, 260)

  ctx.fillStyle = accentHex
  ctx.font = "700 22px ui-monospace, SFMono-Regular, monospace"
  ctx.textAlign = "right"
  ctx.fillText(kicker, vw - 104, 258)

  ctx.strokeStyle = "rgba(244,245,246,0.14)"
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(104, 300)
  ctx.lineTo(vw - 104, 300)
  ctx.stroke()
}

function drawVerticalFooter(ctx: CanvasRenderingContext2D, challengeLine: string, accentHex: string) {
  const vw = POSTER_VERTICAL_W
  const footerY = POSTER_VERTICAL_H - 420

  ctx.strokeStyle = "rgba(244,245,246,0.14)"
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(104, footerY)
  ctx.lineTo(vw - 104, footerY)
  ctx.stroke()

  ctx.fillStyle = "#F4F5F6"
  ctx.font = "800 28px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.textAlign = "center"
  ctx.fillText(challengeLine, vw / 2, footerY + 54)

  // High-contrast CTA pill
  ctx.fillStyle = accentHex
  ctx.fillRect(vw / 2 - 220, footerY + 84, 440, 74)
  ctx.fillStyle = "#12141A"
  ctx.font = "900 34px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText("GLISSO.ORG →", vw / 2, footerY + 133)

  ctx.fillStyle = "rgba(244,245,246,0.58)"
  ctx.font = "600 20px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText("FREE · NO LOGIN · 60FPS WEB AUDIO", vw / 2, footerY + 196)
}

function drawWrappedText(options: {
  ctx: CanvasRenderingContext2D
  text: string
  x: number
  y: number
  maxWidth: number
  lineHeight: number
  maxLines: number
}): number {
  const words = options.text.split(/\s+/u).filter(Boolean)
  const lines: string[] = []
  let current = ""
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (options.ctx.measureText(candidate).width <= options.maxWidth) {
      current = candidate
    } else {
      if (current) lines.push(current)
      current = word
      if (lines.length === options.maxLines - 1) break
    }
  }
  if (current && lines.length < options.maxLines) lines.push(current)
  let cy = options.y
  for (const line of lines) {
    options.ctx.fillText(line, options.x, cy)
    cy += options.lineHeight
  }
  return cy
}

/** Renders a 1080×1920 vertical 9:16 TikTok/Reels/Status poster for a completed Daily 5 run. */
export function renderVerticalDailyPosterCanvas(options: {
  dateLabel: string
  summaries: StageSummary[]
  streak: number
}): HTMLCanvasElement {
  const vw = POSTER_VERTICAL_W
  const vh = POSTER_VERTICAL_H
  const canvas = document.createElement("canvas")
  canvas.width = vw
  canvas.height = vh
  const ctx = canvas.getContext("2d")
  if (!ctx) return canvas

  const allResults = options.summaries.flatMap((s) => s.results)
  const totalStray = options.summaries.reduce((sum, s) => sum + s.strayTaps, 0)
  const accuracy = computeAccuracy(allResults, totalStray)
  const avgDelta = computeAvgDeltaMs(allResults)
  const maeMs = computeMaeMs(allResults)
  const grade = gradeFromAccuracy(accuracy)
  const rank = getMusicianRank({ accuracy, maeMs, avgDeltaMs: avgDelta })
  const issue = getDailyIssueNumber(options.dateLabel)
  const allPure = options.summaries.every((s) => s.blindCursor)

  drawVerticalBackdrop(ctx, rank.accentHex)
  drawVerticalBrandHeader(ctx, `DAILY #${issue}${allPure ? " · PURE" : ""}`, rank.accentHex)

  // Hero Score
  ctx.textAlign = "center"
  ctx.fillStyle = "rgba(244,245,246,0.6)"
  ctx.font = "700 22px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(`${options.dateLabel} · UTC SEED`, vw / 2, 366)

  ctx.fillStyle = "#F4F5F6"
  ctx.font = "900 178px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(`${accuracy}%`, vw / 2 - 58, 540)

  ctx.fillStyle = rank.accentHex
  ctx.fillRect(vw / 2 + 206, 412, 128, 128)
  ctx.fillStyle = "#12141A"
  ctx.font = "900 88px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText(grade, vw / 2 + 270, 507)

  // Rank Badge
  ctx.fillStyle = rank.accentHex
  ctx.font = "900 54px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText(rank.title, vw / 2, 646)

  ctx.fillStyle = "rgba(244,245,246,0.72)"
  ctx.font = "500 28px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText(rank.tagline, vw / 2, 696)

  // 3 Stat Tiles
  const tiles = [
    { label: "PRECISION", value: maeMs !== null ? `±${maeMs}ms` : "—" },
    { label: "AVG BIAS", value: avgDelta !== null ? formatSignedMs(avgDelta) : "—" },
    { label: "STREAK", value: `${options.streak}d` },
  ]
  const tileW = 276
  const gap = 22
  const startX = (vw - (tileW * 3 + gap * 2)) / 2
  for (let i = 0; i < tiles.length; i += 1) {
    const tile = tiles[i]
    if (!tile) continue
    const tx = startX + i * (tileW + gap)
    ctx.fillStyle = "#12141A"
    ctx.fillRect(tx, 754, tileW, 124)
    ctx.strokeStyle = "rgba(244,245,246,0.16)"
    ctx.lineWidth = 2
    ctx.strokeRect(tx, 754, tileW, 124)

    ctx.textAlign = "center"
    ctx.fillStyle = "rgba(244,245,246,0.52)"
    ctx.font = "700 18px ui-monospace, SFMono-Regular, monospace"
    ctx.fillText(tile.label, tx + tileW / 2, 798)
    ctx.fillStyle = "#F4F5F6"
    ctx.font = "900 40px ui-monospace, SFMono-Regular, monospace"
    ctx.fillText(tile.value, tx + tileW / 2, 850)
  }

  // 5 Stage Rows
  let rowY = 930
  for (let i = 0; i < options.summaries.length; i += 1) {
    const s = options.summaries[i]
    if (!s) continue
    ctx.fillStyle = "#12141A"
    ctx.fillRect(104, rowY, vw - 208, 92)
    ctx.strokeStyle = "rgba(244,245,246,0.14)"
    ctx.lineWidth = 1.5
    ctx.strokeRect(104, rowY, vw - 208, 92)

    ctx.textAlign = "left"
    ctx.fillStyle = "#FF6B6B"
    ctx.font = "700 22px ui-monospace, SFMono-Regular, monospace"
    ctx.fillText(`0${i + 1} · ${s.meter} · ${s.bpm} BPM`, 132, rowY + 34)

    ctx.textAlign = "right"
    ctx.fillStyle = "#F4F5F6"
    ctx.font = "900 32px ui-monospace, SFMono-Regular, monospace"
    ctx.fillText(`${s.accuracy}%`, vw - 132, rowY + 58)

    // Color-coded note blocks
    let bx = 132
    const maxBlocks = Math.min(20, s.results.length)
    for (let j = 0; j < maxBlocks; j += 1) {
      const r = s.results[j]
      if (!r) continue
      ctx.fillStyle = JUDGMENT_META[r.judgment].stroke
      ctx.fillRect(bx, rowY + 52, 24, 24)
      bx += 30
    }
    rowY += 108
  }

  drawVerticalFooter(ctx, "CAN YOU BEAT MY DAILY SCORE?", rank.accentHex)
  return canvas
}

/** Renders a 1080×1920 vertical 9:16 TikTok/Reels poster for the 16-beat Blind Tempo Test. */
export function renderVerticalTempoPosterCanvas(result: TempoTestResult): HTMLCanvasElement {
  const vw = POSTER_VERTICAL_W
  const vh = POSTER_VERTICAL_H
  const canvas = document.createElement("canvas")
  canvas.width = vw
  canvas.height = vh
  const ctx = canvas.getContext("2d")
  if (!ctx) return canvas

  drawVerticalBackdrop(ctx, result.verdictAccent)
  drawVerticalBrandHeader(ctx, `TEMPO TEST · ${result.bpm} BPM`, result.verdictAccent)

  ctx.textAlign = "center"
  ctx.fillStyle = "#FF6B6B"
  ctx.font = "800 26px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText("RUSHING OR DRAGGING?", vw / 2, 376)

  ctx.fillStyle = result.verdictAccent
  ctx.font = "900 72px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText(result.verdictTitle, vw / 2, 466)

  ctx.fillStyle = "rgba(244,245,246,0.75)"
  ctx.font = "500 28px system-ui, -apple-system, Segoe UI, sans-serif"
  drawWrappedText({
    ctx,
    text: result.verdictTagline,
    x: vw / 2,
    y: 522,
    maxWidth: 780,
    lineHeight: 38,
    maxLines: 2,
  })

  // Hero score
  ctx.fillStyle = "#F4F5F6"
  ctx.font = "900 184px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(`${result.score}`, vw / 2 - 48, 742)
  ctx.fillStyle = "rgba(244,245,246,0.48)"
  ctx.font = "800 50px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText("/100", vw / 2 + 190, 742)

  // Tall 8-beat drift chart
  const gx = 104
  const gy = 816
  const gw = vw - 208
  const gh = 450
  ctx.fillStyle = "#12141A"
  ctx.fillRect(gx, gy, gw, gh)
  ctx.strokeStyle = "rgba(244,245,246,0.18)"
  ctx.lineWidth = 2
  ctx.strokeRect(gx, gy, gw, gh)

  const midY = gy + gh / 2
  const maxAbs = 120
  const bandHalf = (15 / maxAbs) * (gh / 2 - 58)
  ctx.fillStyle = "rgba(16,185,129,0.16)"
  ctx.fillRect(gx + 34, midY - bandHalf, gw - 68, bandHalf * 2)

  ctx.strokeStyle = "rgba(244,245,246,0.42)"
  ctx.setLineDash([8, 8])
  ctx.beginPath()
  ctx.moveTo(gx + 34, midY)
  ctx.lineTo(gx + gw - 34, midY)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = "rgba(244,245,246,0.55)"
  ctx.font = "700 18px ui-monospace, SFMono-Regular, monospace"
  ctx.textAlign = "left"
  ctx.fillText("LATE +120ms", gx + 34, gy + 36)
  ctx.fillText("RUSH -120ms", gx + 34, gy + gh - 22)

  const pts = result.samples.map((s, idx) => {
    const px = gx + 76 + (idx / Math.max(1, result.samples.length - 1)) * (gw - 152)
    const clamped = s.deltaMs === null ? 0 : Math.max(-maxAbs, Math.min(maxAbs, s.deltaMs))
    const py = midY - (clamped / maxAbs) * (gh / 2 - 58)
    return { px, py, sample: s }
  })

  ctx.strokeStyle = result.verdictAccent
  ctx.lineWidth = 6
  ctx.beginPath()
  let started = false
  for (const pt of pts) {
    if (pt.sample.deltaMs === null) continue
    if (!started) {
      ctx.moveTo(pt.px, pt.py)
      started = true
    } else {
      ctx.lineTo(pt.px, pt.py)
    }
  }
  ctx.stroke()

  for (const pt of pts) {
    ctx.beginPath()
    ctx.arc(pt.px, pt.py, pt.sample.deltaMs === null ? 9 : 13, 0, Math.PI * 2)
    ctx.fillStyle = pt.sample.deltaMs === null ? "#f43f5e" : result.verdictAccent
    ctx.fill()
    ctx.strokeStyle = "#12141A"
    ctx.lineWidth = 3.5
    ctx.stroke()

    ctx.fillStyle = "#F4F5F6"
    ctx.font = "700 19px ui-monospace, SFMono-Regular, monospace"
    ctx.textAlign = "center"
    ctx.fillText(
      pt.sample.deltaMs === null ? "X" : formatSignedMs(pt.sample.deltaMs),
      pt.px,
      pt.py - 22,
    )
    ctx.fillStyle = "rgba(244,245,246,0.5)"
    ctx.fillText(`B${pt.sample.beatIndex + 1}`, pt.px, gy + gh - 22)
  }

  // 2 Stat Tiles
  const metrics = [
    { label: "PRECISION (MAE)", value: `±${result.maeMs}ms` },
    { label: "MEAN DRIFT", value: formatSignedMs(result.meanDriftMs) },
  ]
  const mw = 420
  const mgap = 32
  const mx0 = (vw - (mw * 2 + mgap)) / 2
  for (let i = 0; i < metrics.length; i += 1) {
    const m = metrics[i]
    if (!m) continue
    const x = mx0 + i * (mw + mgap)
    ctx.fillStyle = "#12141A"
    ctx.fillRect(x, 1308, mw, 140)
    ctx.strokeStyle = "rgba(244,245,246,0.16)"
    ctx.lineWidth = 2
    ctx.strokeRect(x, 1308, mw, 140)

    ctx.textAlign = "center"
    ctx.fillStyle = "rgba(244,245,246,0.52)"
    ctx.font = "700 20px ui-monospace, SFMono-Regular, monospace"
    ctx.fillText(m.label, x + mw / 2, 1358)
    ctx.fillStyle = "#F4F5F6"
    ctx.font = "900 50px ui-monospace, SFMono-Regular, monospace"
    ctx.fillText(m.value, x + mw / 2, 1420)
  }

  drawVerticalFooter(ctx, `HOLD 8 SILENT BEATS AT ${result.bpm} BPM`, result.verdictAccent)
  return canvas
}

/** Renders a 1080×1920 vertical 9:16 Musical Greeting Card poster for TikTok/WhatsApp Status. */
export function renderVerticalSongCardPosterCanvas(options: {
  song: SongDefinition
  to: string
  from: string
  wish: string
  accuracy: number
  grade: string
  maeMs: number
  score: number
  judgments: JudgmentKind[]
}): HTMLCanvasElement {
  const vw = POSTER_VERTICAL_W
  const vh = POSTER_VERTICAL_H
  const canvas = document.createElement("canvas")
  canvas.width = vw
  canvas.height = vh
  const ctx = canvas.getContext("2d")
  if (!ctx) return canvas

  const theme = SONG_THEME_META[options.song.theme]
  drawVerticalBackdrop(ctx, theme.accent, {
    bgFrom: theme.bgFrom,
    bgTo: theme.bgTo,
    showGrid: true,
  })
  drawVerticalBrandHeader(ctx, `FOR ${options.to.toUpperCase().slice(0, 14)}`, theme.accent)

  ctx.textAlign = "center"
  ctx.fillStyle = theme.accent
  ctx.font = "800 26px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(`${options.song.emoji}  ${theme.label.toUpperCase()}`, vw / 2, 384)

  ctx.fillStyle = "#F4F5F6"
  ctx.font = "900 66px system-ui, -apple-system, Segoe UI, sans-serif"
  drawWrappedText({
    ctx,
    text: options.song.title,
    x: vw / 2,
    y: 472,
    maxWidth: 820,
    lineHeight: 74,
    maxLines: 2,
  })

  ctx.fillStyle = "rgba(244,245,246,0.65)"
  ctx.font = "600 24px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(`${options.song.composer} · ${options.song.meter} · ${options.song.bpm} BPM`, vw / 2, 608)

  if (options.wish) {
    ctx.fillStyle = "rgba(18,20,26,0.62)"
    ctx.fillRect(104, 668, vw - 208, 178)
    ctx.fillStyle = theme.accent
    ctx.fillRect(104, 668, 8, 178)

    ctx.fillStyle = "#fef3c7"
    ctx.font = "italic 600 36px Georgia, Cambria, serif"
    drawWrappedText({
      ctx,
      text: `“${options.wish.slice(0, 64)}”`,
      x: vw / 2,
      y: 744,
      maxWidth: 760,
      lineHeight: 48,
      maxLines: 2,
    })
  }

  // Score hero
  ctx.fillStyle = "#F4F5F6"
  ctx.font = "900 156px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(`${options.accuracy}%`, vw / 2 - 66, 1020)

  ctx.fillStyle = theme.accent
  ctx.fillRect(vw / 2 + 186, 906, 118, 118)
  ctx.fillStyle = "#12141A"
  ctx.font = "900 78px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText(options.grade, vw / 2 + 245, 992)

  ctx.fillStyle = "rgba(244,245,246,0.82)"
  ctx.font = "700 28px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText(`Performed live by ${options.from}`, vw / 2, 1106)

  ctx.fillStyle = "rgba(244,245,246,0.58)"
  ctx.font = "600 22px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(
    `PRECISION ±${options.maeMs}MS  ·  ${options.score.toLocaleString()} PTS`,
    vw / 2,
    1156,
  )

  // Live Judgment Waveform Strip
  const barCount = Math.min(36, Math.max(20, options.judgments.length || 24))
  const waveW = vw - 240
  const barGap = 6
  const barW = (waveW - barGap * (barCount - 1)) / barCount
  const waveMidY = 1288
  for (let i = 0; i < barCount; i += 1) {
    const srcIdx = Math.floor((i / barCount) * Math.max(1, options.judgments.length))
    const j = options.judgments[srcIdx] ?? "perfect"
    const pulse = 0.78 + Math.sin(i * 0.75) * 0.22
    const bh =
      j === "perfect"
        ? Math.round(112 * pulse)
        : j === "good"
          ? Math.round(76 * pulse)
          : j === "early" || j === "late"
            ? Math.round(52 * pulse)
            : 24
    ctx.fillStyle = JUDGMENT_META[j].stroke
    ctx.fillRect(120 + i * (barW + barGap), waveMidY - bh / 2, Math.max(6, barW), bh)
  }

  drawVerticalFooter(ctx, "TAP THE LINK TO HEAR MY RECORDING", theme.accent)
  return canvas
}

/** Renders a 1200×675 Endless Arcade survival poster onto an HTML5 canvas. */
export function renderEndlessPosterCanvas(options: {
  round: number
  score: number
  maxBpm: number
  blindCursor: boolean
}): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext("2d")
  if (!ctx) return canvas

  drawStudioBackdrop(ctx, "#FF6B6B")
  ctx.fillStyle = "#FF6B6B"
  ctx.font = "700 20px ui-monospace, SFMono-Regular, monospace"
  ctx.textAlign = "left"
  ctx.fillText(
    `GLISSO ENDLESS ARCADE${options.blindCursor ? "  ·  PURE READ" : ""}`,
    86,
    118,
  )

  ctx.fillStyle = "#f8fafc"
  ctx.font = "900 96px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(`ROUND ${options.round}`, 86, 258)

  ctx.fillStyle = "#FF6B6B"
  ctx.font = "800 42px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(`Peak ${options.maxBpm} BPM  ·  ${options.score.toLocaleString()} pts`, 86, 336)

  ctx.fillStyle = "#cbd5e1"
  ctx.font = "500 26px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText("3 hearts. +5 BPM every round. How far can your sight-reading go?", 86, 420)

  drawFooter(ctx)
  return canvas
}

/** Renders a 1080×1920 vertical 9:16 TikTok/Reels poster for an Endless Arcade run. */
export function renderVerticalEndlessPosterCanvas(options: {
  round: number
  score: number
  maxBpm: number
  blindCursor: boolean
}): HTMLCanvasElement {
  const vw = POSTER_VERTICAL_W
  const vh = POSTER_VERTICAL_H
  const canvas = document.createElement("canvas")
  canvas.width = vw
  canvas.height = vh
  const ctx = canvas.getContext("2d")
  if (!ctx) return canvas

  drawVerticalBackdrop(ctx, "#FF6B6B")
  drawVerticalBrandHeader(ctx, options.blindCursor ? "ENDLESS · PURE" : "ENDLESS ARCADE", "#FF6B6B")

  ctx.textAlign = "center"
  ctx.fillStyle = "#FF6B6B"
  ctx.font = "800 28px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText("3 HEARTS · +5 BPM EVERY ROUND", vw / 2, 420)

  ctx.fillStyle = "rgba(244,245,246,0.65)"
  ctx.font = "700 32px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText("SURVIVED TO", vw / 2, 560)

  ctx.fillStyle = "#F4F5F6"
  ctx.font = "900 180px ui-monospace, SFMono-Regular, monospace"
  ctx.fillText(`R${options.round}`, vw / 2, 748)

  const stats = [
    { label: "PEAK TEMPO", value: `${options.maxBpm} BPM` },
    { label: "SCORE", value: options.score.toLocaleString() },
  ]
  const sw = 420
  const sx0 = (vw - (sw * 2 + 32)) / 2
  for (let i = 0; i < stats.length; i += 1) {
    const st = stats[i]
    if (!st) continue
    const x = sx0 + i * (sw + 32)
    ctx.fillStyle = "#12141A"
    ctx.fillRect(x, 868, sw, 180)
    ctx.strokeStyle = "rgba(244,245,246,0.16)"
    ctx.lineWidth = 2
    ctx.strokeRect(x, 868, sw, 180)

    ctx.fillStyle = "rgba(244,245,246,0.52)"
    ctx.font = "700 22px ui-monospace, SFMono-Regular, monospace"
    ctx.fillText(st.label, x + sw / 2, 926)
    ctx.fillStyle = i === 0 ? "#FF6B6B" : "#F4F5F6"
    ctx.font = "900 54px ui-monospace, SFMono-Regular, monospace"
    ctx.fillText(st.value, x + sw / 2, 1004)
  }

  ctx.fillStyle = "rgba(244,245,246,0.72)"
  ctx.font = "600 30px system-ui, -apple-system, Segoe UI, sans-serif"
  ctx.fillText("Real-time sight reading under pressure", vw / 2, 1210)

  drawVerticalFooter(ctx, "CAN YOU BEAT MY ROUND?", "#FF6B6B")
  return canvas
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"))
}

/** Downloads the rendered poster canvas directly as a PNG file. */
export function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string): void {
  const link = document.createElement("a")
  link.download = filename
  link.href = canvas.toDataURL("image/png")
  document.body.appendChild(link)
  link.click()
  link.remove()
}

/** Copies a rendered poster canvas as a PNG image to the clipboard, falling back to file download. */
export async function copyCanvasImage(canvas: HTMLCanvasElement, fallbackFilename: string): Promise<"copied" | "downloaded"> {
  try {
    const blob = await canvasToBlob(canvas)
    if (blob && typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
      return "copied"
    }
  } catch {
    // Fall back to direct PNG download when ClipboardItem is unsupported.
  }
  downloadCanvasPng(canvas, fallbackFilename)
  return "downloaded"
}
