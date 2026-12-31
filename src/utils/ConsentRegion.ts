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

export type ConsentRegionBucket = "open" | "strict"
export type CachedConsentRegion = ConsentRegionBucket | ""

export const CONSENT_REGION_TTL_MS = 7 * 24 * 60 * 60 * 1000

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

/**
 * Serializes a consent region bucket with an expiration timestamp.
 * @param options Region bucket, optional current time, and optional TTL in milliseconds.
 * @returns Encoded value in `<region>:<expiryMs>` format.
 */
export function serializeCachedConsentRegion(options: {
  region: ConsentRegionBucket
  nowMs?: number
  ttlMs?: number
}): string {
  const nowMs = options.nowMs ?? Date.now()
  const ttlMs = options.ttlMs ?? CONSENT_REGION_TTL_MS
  return `${options.region}:${nowMs + ttlMs}`
}

/**
 * Parses a stored consent region value, enforcing TTL when present.
 * Accepts legacy plain `"open"` or `"strict"` values for compatibility.
 * @param raw Raw storage value.
 * @param nowMs Current epoch timestamp in milliseconds.
 * @returns Valid region bucket or empty string when missing, malformed, or expired.
 */
export function parseCachedConsentRegion(
  raw: string | null | undefined,
  nowMs = Date.now(),
): CachedConsentRegion {
  if (!raw) {
    return ""
  }
  if (raw === "open" || raw === "strict") {
    return raw
  }
  const parts = raw.split(":")
  if (parts.length !== 2) {
    return ""
  }
  const [bucket, expiryRaw] = parts
  if (bucket !== "open" && bucket !== "strict") {
    return ""
  }
  const expiry = Number(expiryRaw)
  if (!Number.isFinite(expiry) || expiry <= nowMs) {
    return ""
  }
  return bucket
}

function readRegionFromStorage(
  storage: Storage | undefined,
  key: string,
  nowMs: number,
): CachedConsentRegion {
  if (!storage) {
    return ""
  }
  let raw: string | null = null
  try {
    raw = storage.getItem(key)
  } catch {
    return ""
  }
  if (!raw) {
    return ""
  }
  const parsed = parseCachedConsentRegion(raw, nowMs)
  if (parsed) {
    return parsed
  }
  try {
    storage.removeItem(key)
  } catch {
    // Ignore storage cleanup errors in restricted browsing contexts.
  }
  return ""
}

/**
 * Reads a cached consent region from localStorage first, then sessionStorage.
 * Removes expired or malformed entries encountered during lookup.
 * @param key Storage key used for the consent region cache.
 * @param nowMs Current epoch timestamp in milliseconds.
 * @returns Cached region bucket or empty string when absent or expired.
 */
export function readCachedConsentRegion(
  key: string,
  nowMs = Date.now(),
): CachedConsentRegion {
  if (typeof window === "undefined") {
    return ""
  }
  const fromLocal = readRegionFromStorage(window.localStorage, key, nowMs)
  if (fromLocal) {
    return fromLocal
  }
  return readRegionFromStorage(window.sessionStorage, key, nowMs)
}

/**
 * Persists a consent region bucket with TTL to localStorage and sessionStorage.
 * @param options Key name, region bucket, optional current time, and optional TTL in milliseconds.
 */
export function writeCachedConsentRegion(options: {
  key: string
  region: ConsentRegionBucket
  nowMs?: number
  ttlMs?: number
}): void {
  if (typeof window === "undefined") {
    return
  }
  const serialized = serializeCachedConsentRegion({
    region: options.region,
    nowMs: options.nowMs,
    ttlMs: options.ttlMs,
  })
  try {
    window.localStorage.setItem(options.key, serialized)
  } catch {
    // Ignore restricted localStorage errors.
  }
  try {
    window.sessionStorage.setItem(options.key, serialized)
  } catch {
    // Ignore restricted sessionStorage errors.
  }
}
