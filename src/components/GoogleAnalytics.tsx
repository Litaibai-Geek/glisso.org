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
        {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} var consentValue = document.cookie.match(/(?:^|; )${SiteConfig.site.cookieKey}_cookie_consent=([^;]*)/)?.[1]; gtag('consent', 'default', { analytics_storage: consentValue === 'accepted' ? 'granted' : 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500 }); gtag('js', new Date()); gtag('config', '${props.measurementId}');`}
      </Script>
    </>
  )
}
