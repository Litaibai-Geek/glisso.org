"use client"

import { useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { SiteConfig } from "@/config/SiteConfig"
import { Link } from "@/libs/I18nNavigation"
import { getStoredConsent, setStoredConsent } from "@/utils/ConsentStorage"

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void
    posthog?: {
      opt_in_capturing?: () => void
      opt_out_capturing?: () => void
    }
  }
}

const consentCookieName = `${SiteConfig.site.cookieKey}_cookie_consent`
const adConsentCookieName = `${SiteConfig.site.cookieKey}_ad_consent`
const consentRegionStorageKey = `${SiteConfig.site.cookieKey}_consent_region`
const usesOptionalAds = SiteConfig.ads.enabled
const consentCookieMaxAge = 60 * 60 * 24 * 180
const REGION_TIMEOUT_MS = 1200

function readCachedRegion(): "open" | "strict" | "" {
  try {
    const raw = window.sessionStorage.getItem(consentRegionStorageKey)
    return raw === "open" || raw === "strict" ? raw : ""
  } catch {
    return ""
  }
}

function writeCachedRegion(region: "open" | "strict"): void {
  try {
    window.sessionStorage.setItem(consentRegionStorageKey, region)
  } catch {
    // Ignore restricted sessionStorage errors.
  }
}

async function fetchRequiresConsent(): Promise<boolean> {
  const cached = readCachedRegion()
  if (cached) {
    return cached === "strict"
  }

  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), REGION_TIMEOUT_MS)
  try {
    const response = await fetch("/api/consent-region", {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    })
    if (response.ok) {
      const data = (await response.json()) as { requiresConsent?: unknown }
      if (typeof data.requiresConsent === "boolean") {
        writeCachedRegion(data.requiresConsent ? "strict" : "open")
        return data.requiresConsent
      }
    }
  } catch {
    // Fail safe to requiring explicit opt-in consent when region lookup fails.
  } finally {
    window.clearTimeout(timer)
  }
  return true
}

function updateGoogleConsent(analyticsGranted: boolean) {
  window.gtag?.("consent", "update", {
    analytics_storage: analyticsGranted ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  })
  if (analyticsGranted) {
    window.posthog?.opt_in_capturing?.()
  } else {
    window.posthog?.opt_out_capturing?.()
  }
}

export function CookieConsent() {
  const t = useTranslations("Site")
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    const storedConsent = getStoredConsent(consentCookieName)
    const storedAdConsent = usesOptionalAds ? getStoredConsent(adConsentCookieName) : "accepted"
    if (storedConsent && (!usesOptionalAds || storedAdConsent)) {
      // Silently re-sync cookie/storage when recovered after Safari clears cookies.
      setStoredConsent({
        key: consentCookieName,
        value: storedConsent,
        maxAgeSeconds: consentCookieMaxAge,
      })
      if (usesOptionalAds && storedAdConsent) {
        setStoredConsent({
          key: adConsentCookieName,
          value: storedAdConsent,
          maxAgeSeconds: consentCookieMaxAge,
        })
      }
      updateGoogleConsent(storedConsent === "accepted")
    } else {
      void fetchRequiresConsent().then((requiresConsent) => {
        if (cancelled) return
        if (requiresConsent) {
          setIsOpen(true)
        } else {
          updateGoogleConsent(true)
        }
      })
    }
    const openPreferences = () => setIsOpen(true)
    window.addEventListener("open-cookie-consent", openPreferences)
    return () => {
      cancelled = true
      window.removeEventListener("open-cookie-consent", openPreferences)
    }
  }, [])

  function saveConsent(value: "accepted" | "rejected") {
    const analyticsGranted = value === "accepted"
    const wasShowingAds = usesOptionalAds && getStoredConsent(adConsentCookieName) === "accepted"
    setStoredConsent({
      key: consentCookieName,
      value,
      maxAgeSeconds: consentCookieMaxAge,
    })
    if (usesOptionalAds) {
      setStoredConsent({
        key: adConsentCookieName,
        value,
        maxAgeSeconds: consentCookieMaxAge,
      })
      window.dispatchEvent(new Event("game-ad-consent-updated"))
    }
    updateGoogleConsent(analyticsGranted)
    setIsOpen(false)
    // A loaded third-party script cannot be safely unloaded; reload after revoking ads.
    if (wasShowingAds && value === "rejected") window.location.reload()
  }

  if (!isOpen) {
    return null
  }

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-[100] p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cookie-consent-title"
      aria-describedby="cookie-consent-description"
    >
      <div className="mx-auto max-w-5xl rounded-none border border-[#12141A] bg-[#12141A] p-4 text-[#F4F5F6] shadow-2xl shadow-black/40 sm:p-5">
        <div className="md:grid md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-6">
          <div>
            <h2
              id="cookie-consent-title"
              className="nw-display text-sm font-bold tracking-[0.14em] text-[#F4F5F6]"
            >
              {t("cookie_title")}
            </h2>
            <p
              id="cookie-consent-description"
              className="mt-1 text-xs leading-5 text-[#F4F5F6]/70"
            >
              {t.rich(usesOptionalAds ? "cookie_description_optional" : "cookie_description", {
                privacy: (chunks) => (
                  <Link
                    href="/privacy/"
                    className="text-[#FF6B6B] underline underline-offset-2 hover:text-white"
                  >
                    {chunks}
                  </Link>
                ),
              })}
            </p>
          </div>
          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row md:mt-0 md:justify-end">
            <button
              type="button"
              onClick={() => saveConsent("rejected")}
              className="rounded-none border border-white/25 px-4 py-2 text-[11px] font-medium tracking-[0.12em] text-[#F4F5F6] uppercase transition hover:border-white hover:bg-white/10"
            >
              {t(usesOptionalAds ? "reject_optional" : "reject_analytics")}
            </button>
            <button
              type="button"
              onClick={() => saveConsent("accepted")}
              className="nw-chamfer bg-[#FF6B6B] px-5 py-2 text-[11px] font-bold tracking-[0.12em] text-[#12141A] uppercase transition hover:bg-[#F4F5F6]"
            >
              {t(usesOptionalAds ? "accept_optional" : "accept_analytics")}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export function CookieSettingsButton(props: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("open-cookie-consent"))}
      className="text-left hover:text-brand focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      {props.label}
    </button>
  )
}
