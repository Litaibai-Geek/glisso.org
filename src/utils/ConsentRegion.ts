export const EEA_UK_CH_COUNTRIES = new Set<string>([
  "AT",
  "BE",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "ES",
  "SE",
  "IS",
  "LI",
  "NO",
  "GB",
  "CH",
])

/**
 * Checks whether explicit opt-in analytics consent is required for the visitor's country.
 * Fails safe to true (consent required) when country information is absent.
 * @param country Two-letter ISO country code from Cloudflare `request.cf.country`.
 * @returns True for EEA, UK, Switzerland, or unknown regions.
 */
export function isConsentRequiredCountry(country: string | null | undefined): boolean {
  if (!country) {
    return true
  }
  const normalized = country.trim().toUpperCase()
  if (!normalized) {
    return true
  }
  return EEA_UK_CH_COUNTRIES.has(normalized)
}
