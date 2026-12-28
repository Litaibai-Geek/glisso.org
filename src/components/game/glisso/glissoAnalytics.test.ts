import { afterEach, describe, expect, it, vi } from "vitest"
import { trackGameEvent } from "./glissoAnalytics"

describe("trackGameEvent", () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("sends defined event params via window.gtag", () => {
    const gtagSpy = vi.fn()
    vi.stubGlobal("window", { gtag: gtagSpy })

    trackGameEvent("game_start", {
      mode: "songs",
      song_id: "ode-to-joy",
      daily_date: undefined,
    })

    expect(gtagSpy).toHaveBeenCalledTimes(1)
    expect(gtagSpy).toHaveBeenCalledWith("event", "game_start", {
      mode: "songs",
      song_id: "ode-to-joy",
    })
  })

  it("omits call when window.gtag is unavailable", () => {
    vi.stubGlobal("window", {})

    expect(() =>
      trackGameEvent("share_click", {
        channel: "x",
        context: "glisso-daily-2026-12-28",
      }),
    ).not.toThrow()
  })
})
