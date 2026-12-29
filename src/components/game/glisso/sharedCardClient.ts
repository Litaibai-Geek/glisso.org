import {
  isValidShortCardId,
  validateSharedCardRecord,
  type SharedCardRecord,
} from "./sharedCardLogic"

const CREATE_TIMEOUT_MS = 3500
const FETCH_TIMEOUT_MS = 4000

/**
 * Stores a musical card or ghost duel in D1 and returns its short ID.
 * @param record Validated shared card or duel record.
 * @returns Short alphanumeric ID, or null when offline or unavailable.
 */
export async function createShortCard(record: SharedCardRecord): Promise<string | null> {
  if (typeof window === "undefined") {
    return null
  }

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), CREATE_TIMEOUT_MS)
  try {
    const response = await fetch("/api/card", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(record),
    })
    if (!response.ok) {
      return null
    }
    const data = (await response.json()) as { ok?: boolean; id?: unknown }
    if (data.ok && typeof data.id === "string" && isValidShortCardId(data.id)) {
      return data.id
    }
  } catch {
    // Offline or local dev without Worker/D1 binding.
  } finally {
    window.clearTimeout(timer)
  }
  return null
}

/**
 * Loads a stored musical card or ghost duel by its short ID from D1.
 * @param id Short alphanumeric card ID.
 * @returns Validated shared card record, or null when missing or unavailable.
 */
export async function fetchSharedCard(id: string): Promise<SharedCardRecord | null> {
  if (typeof window === "undefined" || !isValidShortCardId(id)) {
    return null
  }

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const response = await fetch(`/api/card/${encodeURIComponent(id)}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    })
    if (!response.ok) {
      return null
    }
    const data = (await response.json()) as { ok?: boolean; kind?: unknown; payload?: unknown }
    if (!data.ok) {
      return null
    }
    const validated = validateSharedCardRecord({ kind: data.kind, payload: data.payload })
    return validated.ok ? validated.data : null
  } catch {
    return null
  } finally {
    window.clearTimeout(timer)
  }
}
