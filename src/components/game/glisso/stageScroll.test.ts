import { describe, expect, it } from "vitest"
import { computeCenteredStageScrollTop } from "./stageScroll"

describe("computeCenteredStageScrollTop", () => {
  it("centers portrait stage below sticky header", () => {
    const result = computeCenteredStageScrollTop({
      scrollY: 420,
      rectTop: -120,
      rectHeight: 500,
      viewportHeight: 740,
      stickyHeaderHeight: 60,
    })

    // nodeTop = 300, usableHeight = 680, offset = (680 - 500) / 2 = 90 => 300 - 60 - 90 = 150
    expect(result).toBe(150)
  })

  it("aligns tall landscape stage near viewport top without sticky header", () => {
    const result = computeCenteredStageScrollTop({
      scrollY: 240,
      rectTop: -40,
      rectHeight: 420,
      viewportHeight: 390,
      stickyHeaderHeight: 0,
    })

    // nodeTop = 200, rectHeight >= usableHeight => 200 - 0 - 8 = 192
    expect(result).toBe(192)
  })

  it("clamps scroll offset to zero near top of page", () => {
    const result = computeCenteredStageScrollTop({
      scrollY: 0,
      rectTop: 80,
      rectHeight: 500,
      viewportHeight: 844,
      stickyHeaderHeight: 60,
    })

    expect(result).toBe(0)
  })
})
