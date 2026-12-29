import { describe, expect, it } from "vitest"
import { isConsentRequiredCountry } from "./ConsentRegion"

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
