import { describe, expect, it } from "vitest"
import sitemap from "@/app/sitemap"

describe("sitemap", () => {
  it("omits every route while the starter site is unconfigured", () => {
    expect(sitemap()).toEqual([])
  })
})
