import type { Metadata, Viewport } from "next"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { setRequestLocale } from "next-intl/server"
import { notFound } from "next/navigation"

import { routing } from "@/libs/I18nRouting"
import { GoogleAnalytics } from "@/components/GoogleAnalytics"
import { PostHogAnalytics } from "@/components/PostHogAnalytics"
import { PvuvAnalytics } from "@/components/PvuvAnalytics"
import { CookieConsent } from "@/components/CookieConsent"
import { AdProvider } from "@/components/AdSlot"
import { SiteConfig } from "@/config/SiteConfig"
import { Env } from "@/libs/Env"
import { getLocaleRobots } from "@/libs/SiteContent"
import "@/styles/global.css"

type ThemeStyle = React.CSSProperties & {
  "--site-color-primary": string
  "--site-color-primary-hover": string
  "--site-color-primary-text": string
}

const themeStyle: ThemeStyle = {
  "--site-color-primary": SiteConfig.brand.primaryColor,
  "--site-color-primary-hover": SiteConfig.brand.primaryHoverColor,
  "--site-color-primary-text": SiteConfig.brand.primaryTextColor,
}

const metadataBaseUrl = SiteConfig.site.url ?? Env.NEXT_PUBLIC_SITE_URL

const baseMetadata: Metadata = {
  metadataBase: metadataBaseUrl ? new URL(metadataBaseUrl) : undefined,
  other: SiteConfig.ads.clientId
    ? { "google-adsense-account": SiteConfig.ads.clientId }
    : undefined,
  verification: {
    google: Env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    other: Env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { "msvalidate.01": Env.NEXT_PUBLIC_BING_SITE_VERIFICATION }
      : undefined,
  },
  icons: [
    { rel: "apple-touch-icon", url: "/apple-touch-icon.png" },
    { rel: "icon", type: "image/png", sizes: "32x32", url: "/favicon-32x32.png" },
    { rel: "icon", type: "image/png", sizes: "16x16", url: "/favicon-16x16.png" },
    { rel: "icon", url: SiteConfig.brand.favicon ?? "/favicon.ico" },
  ],
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
}

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>
}): Promise<Metadata> {
  const { locale } = await props.params
  return { ...baseMetadata, robots: getLocaleRobots(locale) }
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export default async function RootLayout(props: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const { locale } = await props.params

  if (!hasLocale(routing.locales, locale)) {
    notFound()
  }

  setRequestLocale(locale)

  return (
    <html lang={locale} style={themeStyle}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@400;600;700&family=Roboto+Mono:wght@400;500;700&display=swap"
        />
        <PvuvAnalytics
          siteId={Env.NEXT_PUBLIC_PVUV_SITE_ID}
          apiUrl={Env.NEXT_PUBLIC_PVUV_API_URL}
        />
      </head>
      <body className="font-mono antialiased">
        <NextIntlClientProvider>
          {props.children}
          <CookieConsent />
        </NextIntlClientProvider>
        <AdProvider />
        {SiteConfig.analytics.googleAnalyticsEnabled && (
          <GoogleAnalytics measurementId={Env.NEXT_PUBLIC_GA_MEASUREMENT_ID} />
        )}
        <PostHogAnalytics
          apiKey={Env.NEXT_PUBLIC_POSTHOG_KEY}
          apiHost={Env.NEXT_PUBLIC_POSTHOG_HOST}
        />
      </body>
    </html>
  )
}
