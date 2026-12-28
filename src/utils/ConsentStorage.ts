export type ConsentValue = "accepted" | "rejected" | ""

function normalizeConsent(value: string | null | undefined): ConsentValue {
  return value === "accepted" || value === "rejected" ? value : ""
}

function readCookieValue(key: string): string | undefined {
  return document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${key}=`))
    ?.slice(key.length + 1)
}

function readStorageValue(storage: Storage | undefined, key: string): string | null {
  if (!storage) {
    return null
  }
  try {
    return storage.getItem(key)
  } catch {
    return null
  }
}

function writeStorageValue(
  storage: Storage | undefined,
  key: string,
  value: "accepted" | "rejected",
): void {
  if (!storage) {
    return
  }
  try {
    storage.setItem(key, value)
  } catch {
    // Ignore storage errors in restricted browsing contexts.
  }
}

/**
 * Reads a stored consent preference from cookie first, then localStorage, then sessionStorage.
 * @param key Consent key name used across cookie and web storage.
 * @returns Normalized consent state, or empty string when unset.
 */
export function getStoredConsent(key: string): ConsentValue {
  if (typeof document === "undefined") {
    return ""
  }

  const fromCookie = normalizeConsent(readCookieValue(key))
  if (fromCookie) {
    return fromCookie
  }

  if (typeof window === "undefined") {
    return ""
  }

  const fromLocal = normalizeConsent(readStorageValue(window.localStorage, key))
  if (fromLocal) {
    return fromLocal
  }

  return normalizeConsent(readStorageValue(window.sessionStorage, key))
}

/**
 * Persists a consent preference to cookie, localStorage, and sessionStorage.
 * @param options Key name, consent value, and cookie Max-Age in seconds.
 */
export function setStoredConsent(options: {
  key: string
  value: "accepted" | "rejected"
  maxAgeSeconds: number
}): void {
  if (typeof document === "undefined") {
    return
  }

  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : ""
  document.cookie = `${options.key}=${options.value}; Path=/; Max-Age=${options.maxAgeSeconds}; SameSite=Lax${secureFlag}`

  if (typeof window !== "undefined") {
    writeStorageValue(window.localStorage, options.key, options.value)
    writeStorageValue(window.sessionStorage, options.key, options.value)
  }
}
