import type { GameMode } from "./rhythmTypes"

export type TapTimingResolution = {
  allowed: boolean
  isPreEntry: boolean
  effectiveElapsedSec: number
}

/**
 * Resolves whether a tap is eligible for note judgment and computes its elapsed time relative to beat 1.
 * Allows slightly early taps right before the count-in ends so beat 1 is never silently dropped.
 * @param options Current phase timing context and pre-entry grace window.
 * @returns Eligibility flag, pre-entry flag, and offset-adjusted elapsed seconds from beat 1.
 */
export function resolveTapElapsedSec(options: {
  subPhase: "fill" | "call" | "play"
  mode: GameMode
  nowSec: number
  subStartSec: number
  fillDurSec: number
  phraseDurSec: number
  audioOffsetMs: number
  earlyWindowMs: number
}): TapTimingResolution {
  const offsetSec = options.audioOffsetMs / 1000

  if (options.subPhase === "play") {
    return {
      allowed: true,
      isPreEntry: false,
      effectiveElapsedSec: options.nowSec - options.subStartSec - offsetSec,
    }
  }

  if (options.subPhase === "fill" && options.mode !== "echo") {
    const effectiveElapsedSec =
      options.nowSec - (options.subStartSec + options.fillDurSec) - offsetSec
    return {
      allowed: effectiveElapsedSec >= -options.earlyWindowMs / 1000,
      isPreEntry: true,
      effectiveElapsedSec,
    }
  }

  if (options.subPhase === "call" && options.mode === "echo") {
    const effectiveElapsedSec =
      options.nowSec - (options.subStartSec + options.phraseDurSec) - offsetSec
    return {
      allowed: effectiveElapsedSec >= -options.earlyWindowMs / 1000,
      isPreEntry: true,
      effectiveElapsedSec,
    }
  }

  return {
    allowed: false,
    isPreEntry: true,
    effectiveElapsedSec: -999,
  }
}
