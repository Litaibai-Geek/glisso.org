export type GlissoAnalyticsEventMap = {
  game_start: {
    mode: "songs" | "daily" | "endless" | "echo" | "practice" | "tempo"
    song_id?: string
    bpm?: number
    daily_date?: string
  }
  song_complete: {
    song_id: string
    accuracy: number
    grade: string
    score: number
    strict_timing: boolean
  }
  daily_complete: {
    daily_date: string
    accuracy: number
    grade: string
    score: number
    streak: number
    strict_timing: boolean
  }
  endless_complete: {
    round: number
    max_bpm: number
    score: number
    strict_timing: boolean
  }
  tempo_test_complete: {
    bpm: number
    score: number
    mae_ms: number
    verdict: string
  }
  leaderboard_submit: {
    board: string
    board_key: string
    source: "global" | "local"
    strict_timing: boolean
    grade: string
    score: number
  }
  share_click: {
    channel: "x" | "reddit" | "whatsapp" | "tiktok" | "copy_png" | "download_png" | "copy_text"
    context: string
  }
}

/**
 * Dispatches a consent-safe GA4 custom event through window.gtag when available.
 * @param event Event name from the Glisso funnel taxonomy.
 * @param params Event parameters; keys with undefined values are omitted.
 */
export function trackGameEvent<K extends keyof GlissoAnalyticsEventMap>(
  event: K,
  params: GlissoAnalyticsEventMap[K],
): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return
  }

  const cleanedParams: Record<string, string | number | boolean> = {}
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      cleanedParams[key] = value
    }
  }

  window.gtag("event", event, cleanedParams)
}
