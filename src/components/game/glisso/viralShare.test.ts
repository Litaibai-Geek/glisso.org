import { describe, expect, it } from "vitest"
import {
  buildDailyShareBundle,
  buildDuelShareBundle,
  buildEndlessShareBundle,
  buildPlatformShareUrls,
  buildTempoShareBundle,
  buildTrackedShareUrl,
} from "./viralShare"
import type { StageSummary, TempoTestResult } from "./rhythmTypes"

const SAMPLE_STAGE: StageSummary = {
  patternId: "p1",
  title: "Test Pattern",
  meter: "4/4",
  difficulty: "medium",
  bpm: 100,
  blindCursor: false,
  holdMode: false,
  results: [
    { eventId: "e1", judgment: "perfect", deltaMs: 8, skillTag: "quarters" },
    { eventId: "e2", judgment: "good", deltaMs: -42, skillTag: "eighths" },
  ],
  tapMarks: [],
  strayTaps: 0,
  accuracy: 88,
  score: 240,
  maxCombo: 2,
  avgDeltaMs: -17,
  counts: { perfect: 1, good: 1, early: 0, late: 0, miss: 0 },
}

const SAMPLE_TEMPO: TempoTestResult = {
  bpm: 100,
  samples: Array.from({ length: 8 }, (_, idx) => ({
    beatIndex: idx,
    deltaMs: idx % 2 === 0 ? -12 : -36,
  })),
  meanDriftMs: -24,
  maeMs: 24,
  score: 72,
  verdictTitle: "RUSHING!",
  verdictTagline: "Fletcher is throwing a chair. Breathe and sit back.",
  verdictAccent: "#38bdf8",
}

describe("viralShare", () => {
  it("preserves hash payload when adding UTM parameters", () => {
    const url = buildTrackedShareUrl({
      origin: "https://glisso.org",
      pathname: "/",
      source: "whatsapp",
      campaign: "song",
      hash: "#card=s=ode-to-joy&to=Maya",
    })
    expect(url).toBe(
      "https://glisso.org/?utm_source=whatsapp&utm_medium=social&utm_campaign=song#card=s=ode-to-joy&to=Maya",
    )
  })

  it("omits UTM parameters for short card hash links", () => {
    const url = buildTrackedShareUrl({
      origin: "https://glisso.org",
      pathname: "/",
      source: "x",
      campaign: "song",
      hash: "#c=7kP2mX9",
    })
    expect(url).toBe("https://glisso.org/#c=7kP2mX9")
  })

  it("builds Daily share copy tailored for X, Reddit, WhatsApp, and TikTok", () => {
    const bundle = buildDailyShareBundle({
      dateLabel: "2026-12-26",
      summaries: [SAMPLE_STAGE],
      streak: 3,
      origin: "https://glisso.org",
      pathname: "/",
    })
    const urls = buildPlatformShareUrls({
      bundle,
      origin: "https://glisso.org",
      pathname: "/",
    })

    expect(urls.x).toContain("https://twitter.com/intent/tweet?text=")
    expect(urls.reddit).toContain("https://www.reddit.com/submit?type=TEXT&title=")
    expect(urls.whatsapp).toContain("https://wa.me/?text=")
    expect(bundle.xText.length).toBeLessThanOrEqual(250)
    expect(bundle.redditTitle).not.toContain("#glisso")
    expect(bundle.tiktokCaption).toContain("#glisso")
    expect(bundle.tiktokCaption).toContain("#rhythmgame")
  })

  it("builds Tempo Test share copy with drift bars and Whiplash hashtags", () => {
    const bundle = buildTempoShareBundle({
      result: SAMPLE_TEMPO,
      origin: "https://glisso.org",
      pathname: "/",
    })
    expect(bundle.headline).toBe("RUSHING! · 72/100")
    expect(bundle.tiktokCaption).toContain("#rushingordragging")
    expect(bundle.xText.length).toBeLessThanOrEqual(250)
  })

  it("builds Ghost Duel and Endless share bundles with tracked links", () => {
    const duel = buildDuelShareBundle({
      playerName: "RivalMax",
      meter: "4/4",
      difficulty: "easy",
      bpm: 140,
      accuracy: 78,
      maeMs: 35,
      duelUrl: "https://glisso.org/#duel=m=4%2F4",
    })
    const endless = buildEndlessShareBundle({
      round: 5,
      score: 4200,
      maxBpm: 105,
      blindCursor: true,
      origin: "https://glisso.org",
      pathname: "/",
    })
    expect(duel.whatsappText).toContain("78%")
    expect(endless.redditTitle).toContain("PURE READ")
    expect(endless.tiktokCaption).toContain("#musictok")
  })
})
