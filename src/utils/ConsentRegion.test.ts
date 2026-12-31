import { afterEach, describe, expect, it, vi } from "vitest"
import {
  CONSENT_REGION_TTL_MS,
  isConsentRequiredCountry,
  parseCachedConsentRegion,
  readCachedConsentRegion,
  serializeCachedConsentRegion,
  writeCachedConsentRegion,
} from "./ConsentRegion"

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

describe("isConsentRequiredCountry", () => {
  it("requires consent for EEA, UK, and Switzerland codes", () => {
    expect(isConsentRequiredCountry("DE")).toBe(true)
    expect(isConsentRequiredCountry("fr")).toBe(true)
    expect(isConsentRequiredCountry("GB")).toBe(true)
    expect(isConsentRequiredCountry("CH")).toBe(true)
    expect(isConsentRequiredCountry("NO")).toBe(true)
  })

  it("requires consent when country is missing or empty", () => {
    expect(isConsentRequiredCountry(null)).toBe(true)
    expect(isConsentRequiredCountry(undefined)).toBe(true)
    expect(isConsentRequiredCountry("")).toBe(true)
    expect(isConsentRequiredCountry("   ")).toBe(true)
  })

  it("exempts non-EEA regions from blocking opt-in banner", () => {
    expect(isConsentRequiredCountry("US")).toBe(false)
    expect(isConsentRequiredCountry("CA")).toBe(false)
    expect(isConsentRequiredCountry("JP")).toBe(false)
    expect(isConsentRequiredCountry("TW")).toBe(false)
    expect(isConsentRequiredCountry("AU")).toBe(false)
    expect(isConsentRequiredCountry("SG")).toBe(false)
  })
})

describe("consent region cache helpers", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("serializes region with default seven-day TTL", () => {
    const nowMs = 1_000_000
    expect(serializeCachedConsentRegion({ region: "open", nowMs })).toBe(
      `open:${nowMs + CONSENT_REGION_TTL_MS}`,
    )
  })

  it("parses valid, legacy, expired, and malformed values", () => {
    expect(parseCachedConsentRegion("open:2000", 1000)).toBe("open")
    expect(parseCachedConsentRegion("strict:2000", 1000)).toBe("strict")
    expect(parseCachedConsentRegion("open", 1000)).toBe("open")
    expect(parseCachedConsentRegion("strict", 1000)).toBe("strict")
    expect(parseCachedConsentRegion("open:1000", 1000)).toBe("")
    expect(parseCachedConsentRegion("open:999", 1000)).toBe("")
    expect(parseCachedConsentRegion("unknown:2000", 1000)).toBe("")
    expect(parseCachedConsentRegion("open:bad", 1000)).toBe("")
    expect(parseCachedConsentRegion("open:2000:extra", 1000)).toBe("")
    expect(parseCachedConsentRegion(null, 1000)).toBe("")
  })

  it("reads valid value from localStorage before sessionStorage", () => {
    const localStorage = createMemoryStorage()
    const sessionStorage = createMemoryStorage()
    localStorage.setItem("region", "open:5000")
    sessionStorage.setItem("region", "strict:5000")
    vi.stubGlobal("window", { localStorage, sessionStorage })

    expect(readCachedConsentRegion("region", 1000)).toBe("open")
  })

  it("removes expired localStorage entry and falls back to sessionStorage", () => {
    const localStorage = createMemoryStorage()
    const sessionStorage = createMemoryStorage()
    localStorage.setItem("region", "open:500")
    sessionStorage.setItem("region", "strict:5000")
    vi.stubGlobal("window", { localStorage, sessionStorage })

    expect(readCachedConsentRegion("region", 1000)).toBe("strict")
    expect(localStorage.getItem("region")).toBeNull()
  })

  it("falls back to sessionStorage when localStorage throws", () => {
    const sessionStorage = createMemoryStorage()
    sessionStorage.setItem("region", "open:5000")
    const throwingLocalStorage = {
      ...createMemoryStorage(),
      getItem: () => {
        throw new Error("SecurityError")
      },
    }
    vi.stubGlobal("window", { localStorage: throwingLocalStorage, sessionStorage })

    expect(readCachedConsentRegion("region", 1000)).toBe("open")
  })

  it("writes serialized region to both storages and ignores localStorage errors", () => {
    const localStorage = createMemoryStorage()
    const sessionStorage = createMemoryStorage()
    vi.stubGlobal("window", { localStorage, sessionStorage })

    writeCachedConsentRegion({ key: "region", region: "open", nowMs: 1000, ttlMs: 5000 })
    expect(localStorage.getItem("region")).toBe("open:6000")
    expect(sessionStorage.getItem("region")).toBe("open:6000")

    const throwingLocalStorage = {
      ...createMemoryStorage(),
      setItem: () => {
        throw new Error("QuotaExceededError")
      },
    }
    const fallbackSession = createMemoryStorage()
    vi.stubGlobal("window", { localStorage: throwingLocalStorage, sessionStorage: fallbackSession })

    writeCachedConsentRegion({ key: "region", region: "strict", nowMs: 1000, ttlMs: 5000 })
    expect(fallbackSession.getItem("region")).toBe("strict:6000")
  })
})
