import { describe, expect, it } from "vitest"
import { EVERGREEN_TOOL_LIST, EVERGREEN_TOOL_SPECS } from "./evergreenTools"

describe("EVERGREEN_TOOL_SPECS", () => {
  it("defines unique trailing-slash paths across all tool pages", () => {
    const paths = EVERGREEN_TOOL_LIST.map((spec) => spec.path)
    expect(new Set(paths).size).toBe(paths.length)
    for (const path of paths) {
      expect(path.startsWith("/")).toBe(true)
      expect(path.endsWith("/")).toBe(true)
    }
  })

  it("keeps SEO descriptions within snippet length limits", () => {
    for (const spec of EVERGREEN_TOOL_LIST) {
      expect(spec.seoDescription.length).toBeGreaterThanOrEqual(110)
      expect(spec.seoDescription.length).toBeLessThanOrEqual(160)
      expect(spec.seoTitle.length).toBeGreaterThan(20)
    }
  })

  it("provides complete structured content and trailing-slash internal links", () => {
    for (const key of ["tempo-test", "rhythm-trainer", "rhythm-ear-training"] as const) {
      const spec = EVERGREEN_TOOL_SPECS[key]
      expect(spec.controls.length).toBeGreaterThanOrEqual(3)
      expect(spec.tips.length).toBeGreaterThanOrEqual(3)
      expect(spec.tableRows.length).toBeGreaterThanOrEqual(4)
      expect(spec.faqItems.length).toBeGreaterThanOrEqual(4)
      expect(spec.relatedLinks.length).toBeGreaterThanOrEqual(4)

      for (const faq of spec.faqItems) {
        if (faq.href) {
          expect(faq.href.startsWith("/")).toBe(true)
          expect(faq.href.endsWith("/")).toBe(true)
        }
      }
      for (const link of spec.relatedLinks) {
        expect(link.href.startsWith("/")).toBe(true)
        expect(link.href.endsWith("/")).toBe(true)
      }
    }
  })
})
