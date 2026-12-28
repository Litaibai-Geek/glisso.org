import { afterEach, describe, expect, it, vi } from "vitest"
import { getStoredConsent, setStoredConsent } from "./ConsentStorage"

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

describe("ConsentStorage", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("reads consent from document.cookie first", () => {
    const localStorage = createMemoryStorage()
    const sessionStorage = createMemoryStorage()
    localStorage.setItem("site_cookie_consent", "rejected")
    sessionStorage.setItem("site_cookie_consent", "rejected")

    vi.stubGlobal("document", { cookie: "other=1; site_cookie_consent=accepted" })
    vi.stubGlobal("window", { localStorage, sessionStorage })

    expect(getStoredConsent("site_cookie_consent")).toBe("accepted")
  })

  it("falls back to localStorage when cookie is missing", () => {
    const localStorage = createMemoryStorage()
    const sessionStorage = createMemoryStorage()
    localStorage.setItem("site_cookie_consent", "accepted")

    vi.stubGlobal("document", { cookie: "" })
    vi.stubGlobal("window", { localStorage, sessionStorage })

    expect(getStoredConsent("site_cookie_consent")).toBe("accepted")
  })

  it("falls back to sessionStorage when cookie and localStorage fail", () => {
    const sessionStorage = createMemoryStorage()
    sessionStorage.setItem("site_cookie_consent", "rejected")
    const throwingLocalStorage = {
      ...createMemoryStorage(),
      getItem: () => {
        throw new Error("SecurityError")
      },
    }

    vi.stubGlobal("document", { cookie: "" })
    vi.stubGlobal("window", { localStorage: throwingLocalStorage, sessionStorage })

    expect(getStoredConsent("site_cookie_consent")).toBe("rejected")
  })

  it("writes consent to cookie and storage without Secure on HTTP", () => {
    const localStorage = createMemoryStorage()
    const sessionStorage = createMemoryStorage()
    const doc = { cookie: "" }

    vi.stubGlobal("document", doc)
    vi.stubGlobal("window", {
      localStorage,
      sessionStorage,
      location: { protocol: "http:" },
    })

    setStoredConsent({
      key: "site_cookie_consent",
      value: "accepted",
      maxAgeSeconds: 3600,
    })

    expect(doc.cookie).toBe("site_cookie_consent=accepted; Path=/; Max-Age=3600; SameSite=Lax")
    expect(localStorage.getItem("site_cookie_consent")).toBe("accepted")
    expect(sessionStorage.getItem("site_cookie_consent")).toBe("accepted")
  })

  it("appends Secure flag when persisting over HTTPS", () => {
    const localStorage = createMemoryStorage()
    const sessionStorage = createMemoryStorage()
    const doc = { cookie: "" }

    vi.stubGlobal("document", doc)
    vi.stubGlobal("window", {
      localStorage,
      sessionStorage,
      location: { protocol: "https:" },
    })

    setStoredConsent({
      key: "site_cookie_consent",
      value: "rejected",
      maxAgeSeconds: 7200,
    })

    expect(doc.cookie).toBe(
      "site_cookie_consent=rejected; Path=/; Max-Age=7200; SameSite=Lax; Secure",
    )
    expect(localStorage.getItem("site_cookie_consent")).toBe("rejected")
    expect(sessionStorage.getItem("site_cookie_consent")).toBe("rejected")
  })
})
