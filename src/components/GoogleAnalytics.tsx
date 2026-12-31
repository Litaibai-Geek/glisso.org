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
        {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} var consentKey = '${SiteConfig.site.cookieKey}_cookie_consent'; var regionKey = '${SiteConfig.site.cookieKey}_consent_region'; function readKey(k){var v='';try{v=localStorage.getItem(k)||'';}catch(e){}if(!v){try{v=sessionStorage.getItem(k)||'';}catch(e){}}return v;} var consentValue = document.cookie.match(/(?:^|; )${SiteConfig.site.cookieKey}_cookie_consent=([^;]*)/)?.[1] || ''; if (!consentValue) { consentValue = readKey(consentKey); } var rawRegion = readKey(regionKey); var cachedRegion = ''; if (rawRegion === 'open' || rawRegion === 'strict') { cachedRegion = rawRegion; } else if (rawRegion) { var rp = rawRegion.split(':'); if (rp.length === 2 && (rp[0] === 'open' || rp[0] === 'strict') && Number(rp[1]) > Date.now()) { cachedRegion = rp[0]; } } var analyticsGranted = consentValue === 'accepted' || (!consentValue && cachedRegion === 'open'); var defaultConsent = { analytics_storage: analyticsGranted ? 'granted' : 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' }; if (!analyticsGranted) { defaultConsent.wait_for_update = 1500; } gtag('consent', 'default', defaultConsent); gtag('js', new Date()); gtag('config', '${props.measurementId}');`}
      </Script>
    </>
  )
}
