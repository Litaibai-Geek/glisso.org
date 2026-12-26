import { describe, expect, it } from "vitest"
import {
  buildDailyPatterns,
  buildEndlessPattern,
  buildPracticePattern,
  getPastUtcDates,
} from "./rhythmPatterns"
import {
  classifyTiming,
  computeAccuracy,
  computeTempoTestResult,
  decodeChallengeHash,
  decodeDuelHash,
  decodeMusicalCardHash,
  encodeChallengeHash,
  encodeDuelHash,
  encodeMusicalCardHash,
  getDailyGrooveStyle,
  getDailyIssueNumber,
  getMeterSpec,
  getMultiplierForCombo,
  getMusicianRank,
  type Difficulty,
  type Meter,
  type SkillFocus,
} from "./rhythmTypes"
import { SONG_LIBRARY, buildFullSongPattern, estimateSongDurationSec } from "./songLibrary"

describe("rhythmPatterns", () => {
  it("generates deterministic daily 5 sequences across meters", () => {
    const first = buildDailyPatterns("2026-12-26")
    const second = buildDailyPatterns("2026-12-26")
    expect(first).toEqual(second)
    expect(first).toHaveLength(5)
    expect(first.map((p) => p.meter)).toEqual(["4/4", "3/4", "4/4", "6/8", "4/4"])

    for (const pattern of first) {
      const spec = getMeterSpec(pattern.meter)
      expect(pattern.totalTicks).toBe(spec.ticksPerBar * 2)
      let cursor = 0
      for (const ev of pattern.events) {
        expect(ev.startTick).toBe(cursor)
        cursor += ev.ticks
      }
      expect(cursor).toBe(pattern.totalTicks)
      expect(pattern.playableCount).toBeGreaterThanOrEqual(4)
    }
  })

  it("fills bars exactly across all meters, difficulties, and skill focuses", () => {
    const meters: Meter[] = ["4/4", "3/4", "6/8"]
    const diffs: Difficulty[] = ["easy", "medium", "hard"]
    const focuses: SkillFocus[] = ["all", "dotted", "sixteenths", "triplets", "syncopation", "rests"]

    for (const meter of meters) {
      const spec = getMeterSpec(meter)
      for (const difficulty of diffs) {
        for (const focus of focuses) {
          for (let nonce = 1; nonce <= 5; nonce += 1) {
            const pattern = buildPracticePattern({
              meter,
              difficulty,
              focus,
              bpm: 92,
              nonce,
            })
            expect(pattern.totalTicks).toBe(spec.ticksPerBar * 2)
            let cursor = 0
            for (const ev of pattern.events) {
              expect(ev.startTick).toBe(cursor)
              cursor += ev.ticks
            }
            expect(cursor).toBe(pattern.totalTicks)
            expect(pattern.playableCount).toBeGreaterThanOrEqual(2)
          }
        }
      }
    }
  })

  it("ramps tempo and meter safely in endless mode", () => {
    for (let round = 1; round <= 15; round += 1) {
      const p = buildEndlessPattern({ round, seed: 42 })
      const spec = getMeterSpec(p.meter)
      expect(p.totalTicks).toBe(spec.ticksPerBar * 2)
      expect(p.bpm).toBeGreaterThanOrEqual(64)
      expect(p.bpm).toBeLessThanOrEqual(150)
    }
  })

  it("lists past UTC date keys in reverse chronological order", () => {
    const dates = getPastUtcDates(8, new Date("2026-12-26T12:00:00Z"))
    expect(dates).toHaveLength(8)
    expect(dates[0]).toBe("2026-12-26")
    expect(dates[7]).toBe("2026-12-19")
  })
})

describe("timing and challenge encoding", () => {
  it("classifies millisecond offsets into exact judgment tiers", () => {
    // Standard arcade mode (±70 / ±135 / ±210)
    expect(classifyTiming(0)).toBe("perfect")
    expect(classifyTiming(-70)).toBe("perfect")
    expect(classifyTiming(110)).toBe("good")
    expect(classifyTiming(-170)).toBe("early")
    expect(classifyTiming(185)).toBe("late")
    expect(classifyTiming(230)).toBe("miss")
    // Pro Strict mode (±42 / ±88 / ±165)
    expect(classifyTiming(50, true)).toBe("good")
    expect(classifyTiming(120, true)).toBe("late")
    expect(classifyTiming(180, true)).toBe("miss")
  })

  it("applies a gentle penalty for stray taps inside accuracy calculation", () => {
    const results = [
      { eventId: "1", judgment: "perfect" as const, deltaMs: 4, skillTag: "quarters" as const },
      { eventId: "2", judgment: "perfect" as const, deltaMs: -6, skillTag: "quarters" as const },
    ]
    expect(computeAccuracy(results, 0)).toBe(100)
    expect(computeAccuracy(results, 2)).toBe(67)
  })

  it("round-trips challenge URL hashes cleanly", () => {
    const payload = {
      m: "6/8" as const,
      d: "hard" as const,
      f: "dotted" as const,
      b: 88,
      n: 7,
      l: 1 as const,
      t: 94,
    }
    const hash = encodeChallengeHash(payload)
    expect(decodeChallengeHash(hash)).toEqual(payload)
    expect(decodeChallengeHash("#challenge=bad")).toBeNull()
  })

  it("round-trips Ghost Duel URL hashes including misses and handle sanitization", () => {
    const hash = encodeDuelHash({
      m: "4/4",
      d: "medium",
      f: "triplets",
      b: 96,
      n: 3,
      l: 1,
      u: "Alex<script>!",
      a: 94,
      p: 14,
      o: [4, -8, null, 12, 0],
    })
    const parsed = decodeDuelHash(hash)
    expect(parsed).toEqual({
      m: "4/4",
      d: "medium",
      f: "triplets",
      b: 96,
      n: 3,
      l: 1,
      u: "Alexscript",
      a: 94,
      p: 14,
      o: [4, -8, null, 12, 0],
    })
  })

  it("computes sequential daily issue numbers and tempo test verdicts", () => {
    expect(getDailyIssueNumber("2026-12-26")).toBe(1)
    expect(getDailyIssueNumber("2026-12-27")).toBe(2)

    const metro = computeTempoTestResult({
      bpm: 100,
      samples: Array.from({ length: 8 }, (_, beatIndex) => ({ beatIndex, deltaMs: beatIndex % 2 === 0 ? 6 : -5 })),
    })
    expect(metro.verdictTitle).toBe("HUMAN METRONOME")

    const rushing = computeTempoTestResult({
      bpm: 100,
      samples: Array.from({ length: 8 }, (_, beatIndex) => ({ beatIndex, deltaMs: -36 })),
    })
    expect(rushing.verdictTitle).toBe("RUSHING!")

    const dragging = computeTempoTestResult({
      bpm: 100,
      samples: Array.from({ length: 8 }, (_, beatIndex) => ({ beatIndex, deltaMs: 42 })),
    })
    expect(dragging.verdictTitle).toBe("DRAGGING!")

    expect(getMusicianRank({ accuracy: 97, maeMs: 12, avgDeltaMs: 2 }).title).toBe("HUMAN METRONOME")
  })

  it("scales fever multiplier cleanly and selects deterministic daily groove style", () => {
    expect(getMultiplierForCombo(0)).toBe(1)
    expect(getMultiplierForCombo(3)).toBe(1)
    expect(getMultiplierForCombo(4)).toBe(2)
    expect(getMultiplierForCombo(8)).toBe(3)
    expect(getMultiplierForCombo(12)).toBe(4)
    expect(getDailyGrooveStyle("2026-12-26")).toBe(getDailyGrooveStyle("2026-12-26"))
  })
})

describe("songLibrary and musical greeting cards", () => {
  it("validates exact bar ticks, chords, duration, and notes across all 7 classic songs", () => {
    expect(SONG_LIBRARY).toHaveLength(7)
    for (const song of SONG_LIBRARY) {
      const spec = getMeterSpec(song.meter)
      expect(song.phrases).toHaveLength(8)
      for (const phrase of song.phrases) {
        expect(phrase.totalTicks).toBe(spec.ticksPerBar * 2)
        expect(phrase.customChords).toHaveLength(2)
        let cursor = 0
        for (const ev of phrase.events) {
          expect(ev.startTick).toBe(cursor)
          cursor += ev.ticks
        }
        expect(cursor).toBe(phrase.totalTicks)
        expect(phrase.playableCount).toBeGreaterThanOrEqual(2)
      }

      const full = buildFullSongPattern(song)
      expect(full.bars).toBe(16)
      expect(full.customChords).toHaveLength(16)
      expect(full.totalTicks).toBe(spec.ticksPerBar * 16)
      const estSec = estimateSongDurationSec(song)
      expect(estSec).toBeGreaterThanOrEqual(25)
      expect(estSec).toBeLessThanOrEqual(42)
      let fullCursor = 0
      for (const ev of full.events) {
        expect(ev.startTick).toBe(fullCursor)
        fullCursor += ev.ticks
      }
      expect(fullCursor).toBe(full.totalTicks)
    }
  })

  it("round-trips #card= musical greeting card hashes cleanly including 80-note songs", () => {
    const hash = encodeMusicalCardHash({
      s: "happy-birthday",
      to: "Sarah!",
      fr: "Alex",
      w: "Happy Birthday <3 Have an amazing year!",
      k: "piano",
      a: 96,
      p: 14,
      o: [4, -6, null, 8, 0],
    })
    expect(decodeMusicalCardHash(hash)).toEqual({
      s: "happy-birthday",
      to: "Sarah!",
      fr: "Alex",
      w: "Happy Birthday 3 Have an amazing year!",
      k: "piano",
      a: 96,
      p: 14,
      o: [4, -6, null, 8, 0],
    })
    const longOffsets = Array.from({ length: 80 }, (_, i) => (i % 11 === 0 ? null : (i % 20) - 10))
    const longHash = encodeMusicalCardHash({
      s: "fur-elise",
      to: "Friend",
      fr: "Alex",
      w: "Full 16-bar run",
      k: "piano",
      a: 94,
      p: 12,
      o: longOffsets,
    })
    expect(decodeMusicalCardHash(longHash)?.o).toHaveLength(80)
    expect(decodeMusicalCardHash(longHash)?.o).toEqual(longOffsets)
    expect(decodeMusicalCardHash("#card=s=INVALID")).toBeNull()
  })
})
