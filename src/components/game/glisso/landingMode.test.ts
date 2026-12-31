import { afterEach, describe, expect, it, vi } from "vitest"
import { createDefaultProfile } from "./glissoStorage"
import {
  FIRST_VISIT_SESSION_KEY,
  hasPlayedBefore,
  readIsFirstVisitSession,
  resolveLandingMode,
} from "./landingMode"

function createMemoryStorage() {
  const store = new Map<string, string>()
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => {
      store.delete(key)
    },
    clear: () => {
      store.clear()
    },
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size
    },
  }
}

describe("hasPlayedBefore", () => {
  it("returns false for default profile", () => {
    expect(hasPlayedBefore(createDefaultProfile())).toBe(false)
  })

  it("returns true when gameplay history exists", () => {
    const base = createDefaultProfile()
    expect(hasPlayedBefore({ ...base, totalNotes: 1 })).toBe(true)
    expect(hasPlayedBefore({ ...base, streak: 1 })).toBe(true)
    expect(hasPlayedBefore({ ...base, lastCompletedDate: "2026-12-30" })).toBe(true)
    expect(
      hasPlayedBefore({
        ...base,
        dailyArchive: {
          "2026-12-30": {
            dateKey: "2026-12-30",
            accuracy: 90,
            grade: "S",
            avgDeltaMs: 12,
            blindCursor: false,
            summaries: [],
          },
        },
      }),
    ).toBe(true)
    expect(
      hasPlayedBefore({
        ...base,
        songBests: {
          "ode-to-joy": { accuracy: 92, grade: "S", score: 1200 },
        },
      }),
    ).toBe(true)
    expect(hasPlayedBefore({ ...base, endlessBestRound: 2 })).toBe(true)
    expect(hasPlayedBefore({ ...base, tempoTestBestScore: 80 })).toBe(true)
  })
})

describe("readIsFirstVisitSession", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("marks sessionStorage on first visit without stored profile", () => {
    const sessionStorage = createMemoryStorage()
    vi.stubGlobal("window", { sessionStorage })

    expect(readIsFirstVisitSession(false)).toBe(true)
    expect(sessionStorage.getItem(FIRST_VISIT_SESSION_KEY)).toBe("1")
  })

  it("returns true on refresh during marked first visit session", () => {
    const sessionStorage = createMemoryStorage()
    sessionStorage.setItem(FIRST_VISIT_SESSION_KEY, "1")
    vi.stubGlobal("window", { sessionStorage })

    expect(readIsFirstVisitSession(true)).toBe(true)
  })

  it("returns false for stored profile in a new session", () => {
    const sessionStorage = createMemoryStorage()
    vi.stubGlobal("window", { sessionStorage })

    expect(readIsFirstVisitSession(true)).toBe(false)
  })

  it("falls back to negated profile presence when sessionStorage throws", () => {
    const throwingSessionStorage = {
      ...createMemoryStorage(),
      getItem: () => {
        throw new Error("SecurityError")
      },
      setItem: () => {
        throw new Error("SecurityError")
      },
    }
    vi.stubGlobal("window", { sessionStorage: throwingSessionStorage })

    expect(readIsFirstVisitSession(false)).toBe(true)
    expect(readIsFirstVisitSession(true)).toBe(false)
  })
})

describe("resolveLandingMode", () => {
  it("routes brand-new visitor to songs", () => {
    expect(
      resolveLandingMode({
        profile: createDefaultProfile(),
        hadStoredProfileBeforeLoad: false,
        isFirstVisitSession: true,
      }),
    ).toBe("songs")
  })

  it("keeps same-session refresh without gameplay on songs", () => {
    expect(
      resolveLandingMode({
        profile: createDefaultProfile(),
        hadStoredProfileBeforeLoad: true,
        isFirstVisitSession: true,
      }),
    ).toBe("songs")
  })

  it("routes returning visitor from prior session to daily", () => {
    expect(
      resolveLandingMode({
        profile: createDefaultProfile(),
        hadStoredProfileBeforeLoad: true,
        isFirstVisitSession: false,
      }),
    ).toBe("daily")
  })

  it("routes player with prior history to daily even in first-visit session", () => {
    expect(
      resolveLandingMode({
        profile: { ...createDefaultProfile(), totalNotes: 12 },
        hadStoredProfileBeforeLoad: true,
        isFirstVisitSession: true,
      }),
    ).toBe("daily")
    expect(
      resolveLandingMode({
        profile: { ...createDefaultProfile(), streak: 2 },
        hadStoredProfileBeforeLoad: true,
        isFirstVisitSession: true,
      }),
    ).toBe("daily")
    expect(
      resolveLandingMode({
        profile: {
          ...createDefaultProfile(),
          songBests: {
            "ode-to-joy": { accuracy: 88, grade: "A", score: 900 },
          },
        },
        hadStoredProfileBeforeLoad: true,
        isFirstVisitSession: true,
      }),
    ).toBe("daily")
    expect(
      resolveLandingMode({
        profile: {
          ...createDefaultProfile(),
          dailyArchive: {
            "2026-12-30": {
              dateKey: "2026-12-30",
              accuracy: 85,
              grade: "A",
              avgDeltaMs: 10,
              blindCursor: false,
              summaries: [],
            },
          },
        },
        hadStoredProfileBeforeLoad: true,
        isFirstVisitSession: true,
      }),
    ).toBe("daily")
    expect(
      resolveLandingMode({
        profile: { ...createDefaultProfile(), endlessBestRound: 3 },
        hadStoredProfileBeforeLoad: true,
        isFirstVisitSession: true,
      }),
    ).toBe("daily")
    expect(
      resolveLandingMode({
        profile: { ...createDefaultProfile(), tempoTestBestScore: 72 },
        hadStoredProfileBeforeLoad: true,
        isFirstVisitSession: true,
      }),
    ).toBe("daily")
  })
})
