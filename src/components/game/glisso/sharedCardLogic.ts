import {
  MAX_BPM,
  MIN_BPM,
  sanitizeCardText,
  sanitizePlayerName,
  type Difficulty,
  type DuelPayload,
  type Meter,
  type MusicalCardPayload,
  type SkillFocus,
  type SoundKit,
} from "./rhythmTypes"

export type SharedCardKind = "card" | "duel"

export type SharedCardRecord =
  | { kind: "card"; payload: MusicalCardPayload }
  | { kind: "duel"; payload: DuelPayload }

const SHORT_ID_PATTERN = /^[A-Za-z0-9]{6,12}$/u
const SONG_SLUG_PATTERN = /^[a-z0-9-]+$/u
const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"
const MAX_OFFSETS = 120

/**
 * Checks whether a string is a valid URL-safe short card identifier.
 * @param id Candidate short card ID.
 * @returns True when the ID is 6-12 ASCII alphanumeric characters.
 */
export function isValidShortCardId(id: string): boolean {
  return SHORT_ID_PATTERN.test(id)
}

/**
 * Encodes a short card ID as a compact URL hash fragment.
 * @param id Valid short card ID.
 * @returns Hash string in the form `#c=<id>`.
 */
export function encodeShortCardHash(id: string): string {
  return `#c=${id}`
}

/**
 * Extracts a validated short card ID from a `#c=<id>` URL hash fragment.
 * @param hash URL hash string.
 * @returns Validated short ID, or null when the hash is not a short card link.
 */
export function decodeShortCardId(hash: string): string | null {
  if (!hash.startsWith("#c=")) {
    return null
  }
  const id = hash.slice("#c=".length).trim()
  return isValidShortCardId(id) ? id : null
}

/**
 * Generates a URL-safe alphanumeric short card ID.
 * @param length Desired ID length (defaults to 7).
 * @returns Random alphanumeric ID string.
 */
export function generateShortCardId(length = 7): string {
  const size = Math.max(6, Math.min(12, Math.floor(length)))
  const chars: string[] = []
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = new Uint8Array(size)
    crypto.getRandomValues(bytes)
    for (let i = 0; i < size; i += 1) {
      const byte = bytes[i] ?? 0
      chars.push(ALPHABET[byte % ALPHABET.length] ?? "a")
    }
    return chars.join("")
  }
  for (let i = 0; i < size; i += 1) {
    const idx = Math.floor(Math.random() * ALPHABET.length)
    chars.push(ALPHABET[idx] ?? "a")
  }
  return chars.join("")
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function sanitizeOffsets(raw: unknown): Array<number | null> | null {
  if (!Array.isArray(raw)) {
    return null
  }
  const clamped: Array<number | null> = []
  for (const item of raw.slice(0, MAX_OFFSETS)) {
    if (item === null) {
      clamped.push(null)
    } else if (typeof item === "number" && Number.isFinite(item)) {
      clamped.push(Math.max(-180, Math.min(180, Math.round(item))))
    } else {
      clamped.push(null)
    }
  }
  return clamped
}

function isSoundKit(value: unknown): value is SoundKit {
  return value === "piano" || value === "rimshot" || value === "marimba" || value === "woodblock"
}

function isMeter(value: unknown): value is Meter {
  return value === "4/4" || value === "3/4" || value === "6/8"
}

function isDifficulty(value: unknown): value is Difficulty {
  return value === "easy" || value === "medium" || value === "hard"
}

function isSkillFocus(value: unknown): value is SkillFocus {
  return (
    value === "all" ||
    value === "dotted" ||
    value === "sixteenths" ||
    value === "triplets" ||
    value === "syncopation" ||
    value === "rests"
  )
}

/**
 * Validates and sanitizes an incoming shared card or ghost duel payload.
 * @param raw Untrusted parsed JSON body.
 * @returns Normalized record on success, or HTTP status and error message on failure.
 */
export function validateSharedCardRecord(
  raw: unknown,
): { ok: true; data: SharedCardRecord } | { ok: false; status: number; error: string } {
  if (!isObjectRecord(raw)) {
    return { ok: false, status: 400, error: "Invalid shared card payload." }
  }

  const kind = raw.kind
  const payload = raw.payload
  if (!isObjectRecord(payload)) {
    return { ok: false, status: 400, error: "Missing shared card payload data." }
  }

  if (kind === "card") {
    const s = typeof payload.s === "string" ? payload.s : ""
    const a = typeof payload.a === "number" ? payload.a : Number.NaN
    const p = typeof payload.p === "number" ? payload.p : Number.NaN
    const offsets = sanitizeOffsets(payload.o)
    if (!SONG_SLUG_PATTERN.test(s)) {
      return { ok: false, status: 400, error: "Invalid song identifier." }
    }
    if (!Number.isFinite(a) || a < 0 || a > 100) {
      return { ok: false, status: 400, error: "Invalid accuracy value." }
    }
    if (!Number.isFinite(p) || p < 0 || p > 180) {
      return { ok: false, status: 400, error: "Invalid precision value." }
    }
    if (!offsets) {
      return { ok: false, status: 400, error: "Invalid timing offsets array." }
    }
    const normalized: MusicalCardPayload = {
      s,
      to: sanitizeCardText(typeof payload.to === "string" ? payload.to : "Friend", 20) || "Friend",
      fr:
        sanitizeCardText(typeof payload.fr === "string" ? payload.fr : "Someone", 16) || "Someone",
      w: sanitizeCardText(typeof payload.w === "string" ? payload.w : "", 48),
      k: isSoundKit(payload.k) ? payload.k : "piano",
      a: Math.round(a),
      p: Math.round(p),
      o: offsets,
    }
    return { ok: true, data: { kind: "card", payload: normalized } }
  }

  if (kind === "duel") {
    const b = typeof payload.b === "number" ? payload.b : Number.NaN
    const n = typeof payload.n === "number" ? payload.n : Number.NaN
    const a = typeof payload.a === "number" ? payload.a : Number.NaN
    const p = typeof payload.p === "number" ? payload.p : Number.NaN
    const l = payload.l === 1 ? 1 : 0
    const offsets = sanitizeOffsets(payload.o)
    if (!isMeter(payload.m) || !isDifficulty(payload.d) || !isSkillFocus(payload.f)) {
      return { ok: false, status: 400, error: "Invalid duel chart parameters." }
    }
    if (!Number.isFinite(b) || b < MIN_BPM || b > MAX_BPM) {
      return { ok: false, status: 400, error: "Invalid duel BPM." }
    }
    if (!Number.isFinite(n) || n < 0) {
      return { ok: false, status: 400, error: "Invalid duel chart nonce." }
    }
    if (!Number.isFinite(a) || a < 0 || a > 100) {
      return { ok: false, status: 400, error: "Invalid accuracy value." }
    }
    if (!Number.isFinite(p) || p < 0 || p > 180) {
      return { ok: false, status: 400, error: "Invalid precision value." }
    }
    if (!offsets) {
      return { ok: false, status: 400, error: "Invalid timing offsets array." }
    }
    const normalized: DuelPayload = {
      m: payload.m,
      d: payload.d,
      f: payload.f,
      b: Math.round(b),
      n: Math.floor(n),
      l,
      u: sanitizePlayerName(typeof payload.u === "string" ? payload.u : "Rival"),
      a: Math.round(a),
      p: Math.round(p),
      o: offsets,
    }
    return { ok: true, data: { kind: "duel", payload: normalized } }
  }

  return { ok: false, status: 400, error: "Unsupported shared card kind." }
}
