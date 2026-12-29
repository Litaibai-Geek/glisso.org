"use client"

/**
 * Loads Google Analytics only when a production measurement ID is configured.
 * @param props Google Analytics configuration.
 * @returns Google Analytics script elements, or nothing when analytics is disabled.
 */

import Script from "next/script"
import { SiteConfig } from "@/config/SiteConfig"
export function GoogleAnalytics(props: { measurementId: string | undefined }) {
  if (!props.measurementId) {
    return null
  }

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${props.measurementId}`}
        strategy="afterInteractive"
      />
      <Script id="google-analytics" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} var consentKey = '${SiteConfig.site.cookieKey}_cookie_consent'; var regionKey = '${SiteConfig.site.cookieKey}_consent_region'; var consentValue = document.cookie.match(/(?:^|; )${SiteConfig.site.cookieKey}_cookie_consent=([^;]*)/)?.[1]; var cachedRegion = ''; try { if (!consentValue) { consentValue = localStorage.getItem(consentKey) || sessionStorage.getItem(consentKey) || ''; } cachedRegion = sessionStorage.getItem(regionKey) || ''; } catch (e) {} var analyticsGranted = consentValue === 'accepted' || (!consentValue && cachedRegion === 'open'); gtag('consent', 'default', { analytics_storage: analyticsGranted ? 'granted' : 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 1500 }); gtag('js', new Date()); gtag('config', '${props.measurementId}');`}
      </Script>
    </>
  )
}
