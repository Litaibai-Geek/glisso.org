import {
  computeAccuracy,
  computeAvgDeltaMs,
  computeMaeMs,
  formatDailyShareCard,
  formatEndlessShareCard,
  formatSignedMs,
  formatTempoTestShareText,
  getDailyIssueNumber,
  getMusicianRank,
  gradeFromAccuracy,
  type Difficulty,
  type Meter,
  type SongDefinition,
  type StageSummary,
  type TempoTestResult,
} from "./rhythmTypes"

export type ShareChannel = "x" | "reddit" | "whatsapp" | "tiktok"

export type ShareSourceMode = "daily" | "tempo" | "song" | "duel" | "endless" | "challenge"

export type ShareBundle = {
  mode: ShareSourceMode
  url: string
  headline: string
  xText: string
  redditTitle: string
  redditBody: string
  whatsappText: string
  tiktokCaption: string
  copyText: string
  filenameBase: string
}

const DEFAULT_SITE_URL = "https://glisso.org/"

function safeBaseUrl(origin?: string, pathname?: string): URL {
  if (origin && /^https?:\/\//u.test(origin)) {
    const cleanPath = pathname && pathname.startsWith("/") ? pathname : "/"
    return new URL(cleanPath, origin)
  }
  return new URL(DEFAULT_SITE_URL)
}

/** Builds a tracked Glisso share URL while preserving #card= or #duel= hash payloads. */
export function buildTrackedShareUrl(options: {
  origin?: string
  pathname?: string
  source: ShareChannel
  campaign: ShareSourceMode
  hash?: string
}): string {
  const url = safeBaseUrl(options.origin, options.pathname)
  if (options.hash && options.hash.startsWith("#c=")) {
    return `${url.origin}${url.pathname}${options.hash}`
  }
  url.searchParams.set("utm_source", options.source)
  url.searchParams.set("utm_medium", "social")
  url.searchParams.set("utm_campaign", options.campaign)
  if (options.hash) {
    url.hash = options.hash.startsWith("#") ? options.hash.slice(1) : options.hash
  }
  return url.toString()
}

function clampXText(text: string, url: string): string {
  // Reserve 24 chars for X's t.co shortened link plus separator.
  const maxBody = 250
  const trimmed = text.trim()
  const body = trimmed.length <= maxBody ? trimmed : `${trimmed.slice(0, maxBody - 1).trimEnd()}…`
  return `${body}\n${url}`
}

/** Builds one-tap intent URLs for X, Reddit, and WhatsApp with channel-specific UTM tags. */
export function buildPlatformShareUrls(options: {
  bundle: ShareBundle
  origin?: string
  pathname?: string
  hash?: string
}): { x: string; reddit: string; whatsapp: string } {
  const xUrl = buildTrackedShareUrl({
    origin: options.origin,
    pathname: options.pathname,
    source: "x",
    campaign: options.bundle.mode,
    hash: options.hash,
  })
  const redditUrl = buildTrackedShareUrl({
    origin: options.origin,
    pathname: options.pathname,
    source: "reddit",
    campaign: options.bundle.mode,
    hash: options.hash,
  })
  const waUrl = buildTrackedShareUrl({
    origin: options.origin,
    pathname: options.pathname,
    source: "whatsapp",
    campaign: options.bundle.mode,
    hash: options.hash,
  })

  const xFull = clampXText(options.bundle.xText, xUrl)
  const redditBody = `${options.bundle.redditBody}\n\nPlay free (no login): ${redditUrl}`
  const waFull = `${options.bundle.whatsappText}\n${waUrl}`

  return {
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(xFull)}`,
    reddit: `https://www.reddit.com/submit?type=TEXT&title=${encodeURIComponent(options.bundle.redditTitle)}&text=${encodeURIComponent(redditBody)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(waFull)}`,
  }
}

/** Builds platform-tailored viral share copy for a completed Daily 5 run. */
export function buildDailyShareBundle(options: {
  dateLabel: string
  summaries: StageSummary[]
  streak: number
  origin?: string
  pathname?: string
}): ShareBundle {
  const allResults = options.summaries.flatMap((s) => s.results)
  const totalStray = options.summaries.reduce((sum, s) => sum + s.strayTaps, 0)
  const accuracy = computeAccuracy(allResults, totalStray)
  const avgDelta = computeAvgDeltaMs(allResults)
  const maeMs = computeMaeMs(allResults)
  const grade = gradeFromAccuracy(accuracy)
  const rank = getMusicianRank({ accuracy, maeMs, avgDeltaMs: avgDelta })
  const issue = getDailyIssueNumber(options.dateLabel)
  const maeText = maeMs !== null ? `±${maeMs}ms` : "—"
  const streakText = options.streak > 0 ? ` · 🔥 ${options.streak}d streak` : ""
  const summaryRows = options.summaries
    .map((s, idx) => `- Phrase ${idx + 1} (${s.meter}, ${s.bpm} BPM): ${s.accuracy}%`)
    .join("\n")

  const baseUrl = buildTrackedShareUrl({
    origin: options.origin,
    pathname: options.pathname,
    source: "tiktok",
    campaign: "daily",
  })
  const emojiCard = formatDailyShareCard({
    dateLabel: options.dateLabel,
    summaries: options.summaries,
    streak: options.streak,
  })

  return {
    mode: "daily",
    url: baseUrl,
    headline: `Daily #${issue} · ${accuracy}% (${grade})`,
    xText: `Glisso Daily #${issue}: ${accuracy}% (${grade}) — ${rank.title} (${maeText})${streakText}\nCan you beat today's 5 sight-reading phrases? #glisso #rhythmgame`,
    redditTitle: `Glisso Daily #${issue} (${options.dateLabel}): ${accuracy}% (${grade}, ${maeText}) — ${rank.title}`,
    redditBody: `Today's 5-stage rhythm sight-reading score on Glisso:\n\n- Overall: **${accuracy}% (${grade})** — ${rank.title}\n- Precision: **${maeText}**${options.streak > 0 ? `\n- Streak: **${options.streak} day(s)**` : ""}\n\n${summaryRows}\n\nTry the exact same UTC seed and compare your timing bias.`,
    whatsappText: `🎵 I got ${accuracy}% (${grade}, ${maeText}) on Glisso Daily #${issue} — ${rank.title}!${streakText}\nBeat my score in 60s (no login):`,
    tiktokCaption: `I got ${accuracy}% (${grade}) on Glisso Daily #${issue} — "${rank.title}" (${maeText}) 🥁\nCan you beat this sight-reading run? Play free at glisso.org\n#glisso #rhythmgame #sightreading #musictheory #musictok`,
    copyText: emojiCard,
    filenameBase: `glisso-daily-${issue}-${options.dateLabel}`,
  }
}

/** Builds platform-tailored viral share copy for the 16-beat Blind Tempo Test. */
export function buildTempoShareBundle(options: {
  result: TempoTestResult
  origin?: string
  pathname?: string
}): ShareBundle {
  const { result } = options
  const driftText = formatSignedMs(result.meanDriftMs)
  const driftBars = result.samples
    .map((s) => {
      if (s.deltaMs === null) return "🟥"
      const abs = Math.abs(s.deltaMs)
      if (abs <= 15) return "🟩"
      if (abs <= 32) return "🟨"
      return s.deltaMs < 0 ? "🟦" : "🟧"
    })
    .join("")

  const baseUrl = buildTrackedShareUrl({
    origin: options.origin,
    pathname: options.pathname,
    source: "tiktok",
    campaign: "tempo",
  })

  return {
    mode: "tempo",
    url: baseUrl,
    headline: `${result.verdictTitle} · ${result.score}/100`,
    xText: `Were you rushing or dragging? I got "${result.verdictTitle}" (${result.score}/100, ±${result.maeMs}ms, drift ${driftText}) at ${result.bpm} BPM.\n${driftBars}\nTest your internal clock #rhythmgame #whiplash`,
    redditTitle: `Blind Tempo Test (${result.bpm} BPM): ${result.verdictTitle} — ${result.score}/100 (±${result.maeMs}ms, drift ${driftText})`,
    redditBody: `Ran the 16-beat Blind Tempo Test (8 guided clicks + 8 silent beats) at **${result.bpm} BPM**:\n\n- Verdict: **${result.verdictTitle}**\n- Score: **${result.score}/100**\n- Precision: **±${result.maeMs}ms**\n- Mean drift: **${driftText}**\n- Beats: ${driftBars}\n\nFun way to test whether you naturally rush or drag when the metronome cuts out.`,
    whatsappText: `🥁 Rushing or dragging test at ${result.bpm} BPM: I scored ${result.score}/100 — "${result.verdictTitle}" (drift ${driftText}).\nTry holding 8 silent beats:`,
    tiktokCaption: `Were you rushing or dragging? 😭 I got "${result.verdictTitle}" (${result.score}/100, drift ${driftText}) at ${result.bpm} BPM.\n8 guided beats, then TOTAL silence. Try it at glisso.org!\n#rushingordragging #whiplash #musictok #drummer #rhythmgame #glisso`,
    copyText: formatTempoTestShareText(result),
    filenameBase: `glisso-tempo-${result.bpm}bpm`,
  }
}

/** Builds platform-tailored viral share copy for a playable Musical Greeting Card. */
export function buildSongCardShareBundle(options: {
  song: SongDefinition
  to: string
  from: string
  wish: string
  accuracy: number
  grade: string
  maeMs: number
  giftUrl: string
}): ShareBundle {
  const wishLine = options.wish ? `"${options.wish}"` : ""
  const summary = `${options.song.emoji} A musical card for ${options.to}: "${options.song.title}" (${options.accuracy}% · ${options.grade})`

  return {
    mode: "song",
    url: options.giftUrl,
    headline: `${options.song.title} · ${options.accuracy}% (${options.grade})`,
    xText: `${options.song.emoji} Played "${options.song.title}" live for ${options.to} (${options.accuracy}% · ${options.grade}, ±${options.maeMs}ms) on Glisso! ${wishLine}\nTap to play back my exact timing #glisso #music`,
    redditTitle: `Made a playable "${options.song.title}" rhythm greeting card (${options.accuracy}% ${options.grade}, ±${options.maeMs}ms)`,
    redditBody: `Performed **${options.song.title}** (${options.song.meter}, ${options.song.bpm} BPM) in Glisso and turned it into a playable Musical Greeting Card.\n\n- Performer: ${options.from}\n- Score: **${options.accuracy}% (${options.grade})** · Precision **±${options.maeMs}ms**${wishLine ? `\n- Note: *${wishLine}*` : ""}`,
    whatsappText: `${summary}${wishLine ? `\n${wishLine}` : ""}\nPerformed live by ${options.from}. Tap to listen & play it back:`,
    tiktokCaption: `I performed "${options.song.title}" live (${options.accuracy}% ${options.grade}) as a playable greeting card for ${options.to} ${options.song.emoji}\nSend one free at glisso.org!\n#glisso #musiccard #rhythmgame #sightreading #musictok`,
    copyText: [
      `${options.song.emoji} A Musical Card for ${options.to} — "${options.song.title}"`,
      wishLine,
      `Performed live by ${options.from} (${options.accuracy}% · ${options.grade})`,
      `Listen & play back: ${options.giftUrl}`,
    ]
      .filter(Boolean)
      .join("\n"),
    filenameBase: `glisso-${options.song.id}-card`,
  }
}

/** Builds platform-tailored viral share copy for a Ghost Duel head-to-head link. */
export function buildDuelShareBundle(options: {
  playerName: string
  meter: Meter
  difficulty: Difficulty
  bpm: number
  accuracy: number
  maeMs: number
  duelUrl: string
}): ShareBundle {
  const grade = gradeFromAccuracy(options.accuracy)
  return {
    mode: "duel",
    url: options.duelUrl,
    headline: `Ghost Duel · ${options.accuracy}% (${grade})`,
    xText: `👻 Ghost Duel: I hit ${options.accuracy}% (${grade}, ±${options.maeMs}ms) on ${options.meter} ${options.bpm} BPM.\nRace my purple ghost markers on Glisso #glisso #rhythmgame`,
    redditTitle: `Glisso Ghost Duel (${options.meter} ${options.difficulty}, ${options.bpm} BPM): Beat ${options.playerName}'s ${options.accuracy}% (±${options.maeMs}ms)`,
    redditBody: `Async rhythm sight-reading duel on Glisso:\n\n- Challenger: **${options.playerName}**\n- Chart: **${options.meter} · ${options.difficulty.toUpperCase()} · ${options.bpm} BPM**\n- Target: **${options.accuracy}% (${grade}) · ±${options.maeMs}ms**\n\nOpen the link to see my exact tap timestamps as purple diamonds on the staff.`,
    whatsappText: `👻 Beat my Glisso Ghost Duel! I got ${options.accuracy}% (${grade}, ±${options.maeMs}ms) on ${options.meter} at ${options.bpm} BPM.\nRace my live timing:`,
    tiktokCaption: `Can you beat ${options.accuracy}% (${grade}) on ${options.meter} at ${options.bpm} BPM? Race my ghost hits free at glisso.org 👻\n#glisso #rhythmgame #sightreading #musicchallenge #musictok`,
    copyText: `👻 Glisso Ghost Duel vs ${options.playerName}\nCan you beat ${options.accuracy}% (${grade}) · ±${options.maeMs}ms on ${options.meter} at ${options.bpm} BPM?\n${options.duelUrl}`,
    filenameBase: `glisso-duel-${options.bpm}bpm`,
  }
}

/** Builds platform-tailored viral share copy for an Endless Arcade run. */
export function buildEndlessShareBundle(options: {
  round: number
  score: number
  maxBpm: number
  blindCursor: boolean
  origin?: string
  pathname?: string
}): ShareBundle {
  const purePart = options.blindCursor ? " · PURE READ" : ""
  const baseUrl = buildTrackedShareUrl({
    origin: options.origin,
    pathname: options.pathname,
    source: "tiktok",
    campaign: "endless",
  })

  return {
    mode: "endless",
    url: baseUrl,
    headline: `Round ${options.round} · ${options.maxBpm} BPM`,
    xText: `Glisso Endless${purePart}: survived to Round ${options.round} (${options.maxBpm} BPM · ${options.score.toLocaleString()} pts)!\n3 hearts, +5 BPM every round #glisso #rhythmgame`,
    redditTitle: `Glisso Endless Arcade${purePart}: Round ${options.round} (${options.maxBpm} BPM, ${options.score.toLocaleString()} pts)`,
    redditBody: `3-heart survival sight-reading run on Glisso Endless:\n\n- Round reached: **${options.round}**\n- Peak tempo: **${options.maxBpm} BPM**\n- Score: **${options.score.toLocaleString()} pts**${options.blindCursor ? "\n- Mode: **Pure Read (no cursor)**" : ""}\n\nHow fast can you read before losing all 3 hearts?`,
    whatsappText: `🔥 I reached Round ${options.round} (${options.maxBpm} BPM, ${options.score.toLocaleString()} pts) on Glisso Endless!\nThink you can survive longer?`,
    tiktokCaption: `Survived to Round ${options.round} at ${options.maxBpm} BPM on Glisso Endless${purePart} 🔥\n3 hearts, +5 BPM every round. Try it free at glisso.org!\n#glisso #rhythmgame #sightreading #musicchallenge #musictok`,
    copyText: formatEndlessShareCard({
      round: options.round,
      score: options.score,
      maxBpm: options.maxBpm,
      blindCursor: options.blindCursor,
    }),
    filenameBase: `glisso-endless-r${options.round}-${options.maxBpm}bpm`,
  }
}

/** Copies text using Clipboard API with a safe offscreen textarea fallback and clears stray selection. */
export async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      window.getSelection()?.removeAllRanges()
      return true
    }
  } catch {
    // Fall back to execCommand below.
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

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"))
}

/** Shares a rendered poster PNG via native Web Share API when available, falling back to download. */
export async function sharePosterNative(options: {
  canvas: HTMLCanvasElement
  filename: string
  title: string
  text: string
  url?: string
}): Promise<"shared" | "downloaded"> {
  try {
    const blob = await canvasToBlob(options.canvas)
    if (blob && typeof File !== "undefined" && typeof navigator.share === "function") {
      const file = new File([blob], options.filename, { type: "image/png" })
      if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: options.title,
          text: options.text,
          url: options.url,
        })
        return "shared"
      }
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return "shared"
    }
  }
  const link = document.createElement("a")
  link.download = options.filename
  link.href = options.canvas.toDataURL("image/png")
  document.body.appendChild(link)
  link.click()
  link.remove()
  return "downloaded"
}
