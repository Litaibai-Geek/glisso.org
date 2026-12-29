import { describe, expect, it } from "vitest"
import { resolveTapElapsedSec } from "./tapTiming"

describe("resolveTapElapsedSec", () => {
  it("allows early tap inside fill pre-entry window", () => {
    const result = resolveTapElapsedSec({
      subPhase: "fill",
      mode: "songs",
      nowSec: 1.94,
      subStartSec: 0,
      fillDurSec: 2,
      phraseDurSec: 8,
      audioOffsetMs: 0,
      earlyWindowMs: 270,
    })

    expect(result.allowed).toBe(true)
    expect(result.isPreEntry).toBe(true)
    expect(result.effectiveElapsedSec).toBeCloseTo(-0.06, 5)
  })

  it("ignores mid-count-in tap before pre-entry window", () => {
    const result = resolveTapElapsedSec({
      subPhase: "fill",
      mode: "daily",
      nowSec: 1.1,
      subStartSec: 0,
      fillDurSec: 2,
      phraseDurSec: 8,
      audioOffsetMs: 0,
      earlyWindowMs: 270,
    })

    expect(result.allowed).toBe(false)
    expect(result.isPreEntry).toBe(true)
  })

  it("blocks fill taps in echo mode and allows late call taps", () => {
    const inFill = resolveTapElapsedSec({
      subPhase: "fill",
      mode: "echo",
      nowSec: 1.95,
      subStartSec: 0,
      fillDurSec: 2,
      phraseDurSec: 4,
      audioOffsetMs: 0,
      earlyWindowMs: 270,
    })
    const inCall = resolveTapElapsedSec({
      subPhase: "call",
      mode: "echo",
      nowSec: 3.95,
      subStartSec: 0,
      fillDurSec: 2,
      phraseDurSec: 4,
      audioOffsetMs: 0,
      earlyWindowMs: 270,
    })

    expect(inFill.allowed).toBe(false)
    expect(inCall.allowed).toBe(true)
    expect(inCall.isPreEntry).toBe(true)
    expect(inCall.effectiveElapsedSec).toBeCloseTo(-0.05, 5)
  })

  it("applies Bluetooth audioOffsetMs to elapsed time", () => {
    const delayed = resolveTapElapsedSec({
      subPhase: "fill",
      mode: "songs",
      nowSec: 2.04,
      subStartSec: 0,
      fillDurSec: 2,
      phraseDurSec: 8,
      audioOffsetMs: 120,
      earlyWindowMs: 270,
    })
    const advanced = resolveTapElapsedSec({
      subPhase: "play",
      mode: "songs",
      nowSec: 1.0,
      subStartSec: 0,
      fillDurSec: 2,
      phraseDurSec: 8,
      audioOffsetMs: -50,
      earlyWindowMs: 270,
    })

    expect(delayed.allowed).toBe(true)
    expect(delayed.effectiveElapsedSec).toBeCloseTo(-0.08, 5)
    expect(advanced.allowed).toBe(true)
    expect(advanced.isPreEntry).toBe(false)
    expect(advanced.effectiveElapsedSec).toBeCloseTo(1.05, 5)
  })

  it("returns play elapsed time without pre-entry flag", () => {
    const result = resolveTapElapsedSec({
      subPhase: "play",
      mode: "songs",
      nowSec: 3.25,
      subStartSec: 2,
      fillDurSec: 2,
      phraseDurSec: 8,
      audioOffsetMs: 0,
      earlyWindowMs: 270,
    })

    expect(result).toEqual({
      allowed: true,
      isPreEntry: false,
      effectiveElapsedSec: 1.25,
    })
  })
})
