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
