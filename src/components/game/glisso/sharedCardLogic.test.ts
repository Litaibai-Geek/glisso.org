import { describe, expect, it } from "vitest"
import {
  decodeShortCardId,
  encodeShortCardHash,
  generateShortCardId,
  isValidShortCardId,
  validateSharedCardRecord,
} from "./sharedCardLogic"

describe("sharedCardLogic", () => {
  it("encodes and decodes valid short card hash", () => {
    const hash = encodeShortCardHash("7kP2mX9")

    expect(hash).toBe("#c=7kP2mX9")
    expect(decodeShortCardId(hash)).toBe("7kP2mX9")
  })

  it("rejects malformed and legacy hashes", () => {
    expect(decodeShortCardId("#card=s=ode-to-joy")).toBeNull()
    expect(decodeShortCardId("#c=bad")).toBeNull()
    expect(decodeShortCardId("#c=bad_id!")).toBeNull()
  })

  it("generates valid seven-character alphanumeric id", () => {
    const id = generateShortCardId()

    expect(id).toHaveLength(7)
    expect(isValidShortCardId(id)).toBe(true)
  })

  it("sanitizes valid musical card payload", () => {
    const result = validateSharedCardRecord({
      kind: "card",
      payload: {
        s: "ode-to-joy",
        to: "Maya",
        fr: "Rival",
        w: "Enjoy my performance!",
        k: "piano",
        a: 86.4,
        p: 67.2,
        o: [-16, 250, null, -320],
      },
    })

    expect(result.ok).toBe(true)
    if (result.ok && result.data.kind === "card") {
      expect(result.data.payload.a).toBe(86)
      expect(result.data.payload.p).toBe(67)
      expect(result.data.payload.o).toEqual([-16, 180, null, -180])
    }
  })

  it("validates duel payload and rejects invalid records", () => {
    const valid = validateSharedCardRecord({
      kind: "duel",
      payload: {
        m: "4/4",
        d: "medium",
        f: "all",
        b: 100,
        n: 3,
        l: 1,
        u: "RivalMax",
        a: 92,
        p: 24,
        o: [10, -12, null],
      },
    })
    const invalidKind = validateSharedCardRecord({ kind: "other", payload: {} })
    const invalidSlug = validateSharedCardRecord({
      kind: "card",
      payload: { s: "BAD SLUG!", a: 80, p: 20, o: [0] },
    })

    expect(valid.ok).toBe(true)
    expect(invalidKind.ok).toBe(false)
    expect(invalidSlug.ok).toBe(false)
  })
})
