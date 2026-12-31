import type { GlissoProfile } from "./rhythmTypes"

export const FIRST_VISIT_SESSION_KEY = "glisso_first_visit_session"

/**
 * Checks whether a profile contains any recorded gameplay history.
 * @param profile Loaded player profile.
 * @returns True when the player has completed or recorded activity before.
 */
export function hasPlayedBefore(profile: GlissoProfile): boolean {
  return (
    profile.totalNotes > 0 ||
    profile.streak > 0 ||
    profile.lastCompletedDate !== null ||
    Object.keys(profile.dailyArchive).length > 0 ||
    Object.keys(profile.songBests).length > 0 ||
    profile.endlessBestRound > 0 ||
    profile.tempoTestBestScore > 0
  )
}

/**
 * Tracks whether the current browser session is the visitor's first session without a stored profile.
 * @param hadStoredProfileBeforeLoad Result of `hasStoredProfile()` captured before `loadProfile()`.
 * @returns True when this tab session began as a brand-new visit.
 */
export function readIsFirstVisitSession(hadStoredProfileBeforeLoad: boolean): boolean {
  if (typeof window === "undefined") return true
  try {
    if (!hadStoredProfileBeforeLoad) {
      window.sessionStorage.setItem(FIRST_VISIT_SESSION_KEY, "1")
      return true
    }
    return window.sessionStorage.getItem(FIRST_VISIT_SESSION_KEY) === "1"
  } catch {
    return !hadStoredProfileBeforeLoad
  }
}

/**
 * Resolves the default landing mode for a visitor without a shared URL hash.
 * New visitors start on Songs; returning players start on Daily Jam.
 * @param options Profile state and first-visit session flags.
 * @returns Landing game mode (`"songs"` or `"daily"`).
 */
export function resolveLandingMode(options: {
  profile: GlissoProfile
  hadStoredProfileBeforeLoad: boolean
  isFirstVisitSession: boolean
}): "songs" | "daily" {
  if (hasPlayedBefore(options.profile)) {
    return "daily"
  }
  if (options.hadStoredProfileBeforeLoad && !options.isFirstVisitSession) {
    return "daily"
  }
  return "songs"
}
