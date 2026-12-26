import { describe, expect, it } from "vitest"
import {
  isValidBoardKey,
  sanitizeLeaderboardName,
  validateLeaderboardSubmission,
} from "./leaderboardLogic"

const NOW = new Date("2026-12-26T12:00:00.000Z")
const TOKEN = "550e8400-e29b-41d4-a716-446655440000"

describe("leaderboardLogic", () => {
  it("sanitizes player nicknames safely", () => {
    expect(sanitizeLeaderboardName("  <script>Ada_99!  ")).toBe("scriptAda_99")
    expect(sanitizeLeaderboardName("Very Long Musician Name Here")).toBe("Very Long Musici")
  })

  it("validates board keys across all 4 boards", () => {
    expect(isValidBoardKey("daily", "2026-12-26", NOW)).toBe(true)
    expect(isValidBoardKey("daily", "2026-12-19", NOW)).toBe(true)
    expect(isValidBoardKey("daily", "2026-11-01", NOW)).toBe(false)
    expect(isValidBoardKey("daily", "2027-01-10", NOW)).toBe(false)
    expect(isValidBoardKey("song", "we-wish-christmas", NOW)).toBe(true)
    expect(isValidBoardKey("song", "unknown-song", NOW)).toBe(false)
    expect(isValidBoardKey("endless", "all", NOW)).toBe(true)
    expect(isValidBoardKey("endless", "2026-12-26", NOW)).toBe(false)
    expect(isValidBoardKey("tempo", "100", NOW)).toBe(true)
    expect(isValidBoardKey("tempo", "137", NOW)).toBe(false)
  })

  it("accepts valid submissions for daily, song, endless, and tempo", () => {
    const daily = validateLeaderboardSubmission(
      {
        board: "daily",
        boardKey: "2026-12-26",
        playerToken: TOKEN,
        playerName: "GrooveCat",
        score: 8420,
        accuracy: 100,
        grade: "S",
        maeMs: 14,
        strictTiming: false,
        deltas: [-12, 18, -8, 16, 10, -20, 14, -14],
        strayTaps: 0,
      },
      NOW,
    )
    expect(daily.ok).toBe(true)

    const song = validateLeaderboardSubmission(
      {
        board: "song",
        boardKey: "ode-to-joy",
        playerToken: TOKEN,
        playerName: "Clara",
        score: 5200,
        accuracy: 92,
        grade: "A",
        maeMs: 30,
        strictTiming: true,
        deltas: [-20, 30, -35, 25, -40, 20, -25, 45],
        strayTaps: 0,
      },
      NOW,
    )
    expect(song.ok).toBe(true)

    const endless = validateLeaderboardSubmission(
      {
        board: "endless",
        boardKey: "all",
        playerToken: TOKEN,
        playerName: "Beats",
        score: 7600,
        accuracy: 86,
        grade: "A",
        maeMs: 28,
        strictTiming: false,
        deltas: [],
        meta: { round: 6, maxBpm: 112 },
      },
      NOW,
    )
    expect(endless.ok).toBe(true)

    const tempo = validateLeaderboardSubmission(
      {
        board: "tempo",
        boardKey: "100",
        playerToken: TOKEN,
        playerName: "Pocket",
        score: 88,
        accuracy: 88,
        grade: "A",
        maeMs: 18,
        strictTiming: false,
        deltas: [-14, 22, -16, 20, -12, 24, -18, 18],
        meta: { bpm: 100, verdict: "Pocket" },
      },
      NOW,
    )
    expect(tempo.ok).toBe(true)
  })

  it("rejects bot zero-variance timing, mismatched MAE, and inflated accuracy", () => {
    const bot = validateLeaderboardSubmission(
      {
        board: "song",
        boardKey: "ode-to-joy",
        playerToken: TOKEN,
        playerName: "Bot99",
        score: 12000,
        accuracy: 100,
        grade: "S",
        maeMs: 0,
        strictTiming: true,
        deltas: [0, 0, 0, 0, 0, 0, 0, 0],
      },
      NOW,
    )
    expect(bot.ok).toBe(false)
    if (!bot.ok) expect(bot.status).toBe(422)

    const badMae = validateLeaderboardSubmission(
      {
        board: "tempo",
        boardKey: "100",
        playerToken: TOKEN,
        playerName: "Cheater",
        score: 99,
        accuracy: 99,
        grade: "S",
        maeMs: 5,
        strictTiming: false,
        deltas: [80, -80, 90, -90, 75, -75, 85, -85],
      },
      NOW,
    )
    expect(badMae.ok).toBe(false)

    const inflated = validateLeaderboardSubmission(
      {
        board: "daily",
        boardKey: "2026-12-26",
        playerToken: TOKEN,
        playerName: "FakeAcc",
        score: 9000,
        accuracy: 100,
        grade: "S",
        maeMs: 140,
        strictTiming: true,
        deltas: [140, -140, 140, -140, 140, -140, 140, -140],
      },
      NOW,
    )
    expect(inflated.ok).toBe(false)
    if (!inflated.ok) expect(inflated.status).toBe(422)
  })

  it("rejects short or profane nicknames and invalid endless ceilings", () => {
    const shortName = validateLeaderboardSubmission(
      {
        board: "endless",
        boardKey: "all",
        playerToken: TOKEN,
        playerName: "A",
        score: 1000,
        accuracy: 80,
        grade: "B",
        maeMs: 30,
        strictTiming: false,
        deltas: [],
        meta: { round: 2 },
      },
      NOW,
    )
    expect(shortName.ok).toBe(false)

    const profane = validateLeaderboardSubmission(
      {
        board: "endless",
        boardKey: "all",
        playerToken: TOKEN,
        playerName: "shitplayer",
        score: 1000,
        accuracy: 80,
        grade: "B",
        maeMs: 30,
        strictTiming: false,
        deltas: [],
        meta: { round: 2 },
      },
      NOW,
    )
    expect(profane.ok).toBe(false)

    const impossibleEndless = validateLeaderboardSubmission(
      {
        board: "endless",
        boardKey: "all",
        playerToken: TOKEN,
        playerName: "Hack",
        score: 90000,
        accuracy: 95,
        grade: "S",
        maeMs: 10,
        strictTiming: false,
        deltas: [],
        meta: { round: 2 },
      },
      NOW,
    )
    expect(impossibleEndless.ok).toBe(false)
  })
})
