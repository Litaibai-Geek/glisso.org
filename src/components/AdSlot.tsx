"use client"

import Script from "next/script"
import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { SiteConfig } from "@/config/SiteConfig"
import type { AdPlacement } from "@/config/SiteConfig"
import { getStoredConsent } from "@/utils/ConsentStorage"

declare global {
  interface Window { adsbygoogle?: Record<string, never>[] }
}

const adConsentName = SiteConfig.site.cookieKey + "_ad_consent"
const adBucketStorageKey = SiteConfig.site.cookieKey + "_ad_bucket"

function hasAdConsent(): boolean {
  return getStoredConsent(adConsentName) === "accepted"
}

function useAdBucket(): boolean {
  const ratio = SiteConfig.ads.trafficRatio ?? 1
  const [inBucket, setInBucket] = useState(ratio >= 1)

  useEffect(() => {
    if (ratio >= 1) {
      setInBucket(true)
      return
    }
    if (ratio <= 0) {
      setInBucket(false)
      return
    }
    try {
      const raw = window.localStorage.getItem(adBucketStorageKey)
      let bucket = raw === null ? Number.NaN : Number(raw)
      if (!Number.isFinite(bucket) || bucket < 0 || bucket >= 1) {
        bucket = Math.random()
        window.localStorage.setItem(adBucketStorageKey, String(bucket))
      }
      setInBucket(bucket < ratio)
    } catch {
      setInBucket(false)
    }
  }, [ratio])

  return inBucket
}

function useAdsConsent() {
  const [allowed,setAllowed] = useState(false)
  useEffect(()=>{
    const refresh=()=>setAllowed(hasAdConsent())
    refresh()
    window.addEventListener("game-ad-consent-updated",refresh)
    return ()=>window.removeEventListener("game-ad-consent-updated",refresh)
  },[])
  return allowed
}

function AdsterraNativeSlot() {
  const consent = useAdsConsent()
  const inBucket = useAdBucket()
  const t = useTranslations("Site")
  const cfg = SiteConfig.ads.adsterra
  if(!cfg?.nativeBannerUrl || !cfg.nativeContainerId || !consent || !inBucket)return null
  return (
    <aside aria-label={t("advertisement")} className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
      <p className="mb-2 text-center text-xs text-slate-400">{t("advertisement")}</p>
      <div id={cfg.nativeContainerId} />
      <Script id="adsterra-native-script" src={cfg.nativeBannerUrl}
        strategy="afterInteractive" data-cfasync="false" />
    </aside>
  )
}

function AdsenseSlot(props: { placement: AdPlacement }) {
  const consent = useAdsConsent()
  const inBucket = useAdBucket()
  const t = useTranslations("Site")
  const adRef = useRef<HTMLModElement>(null)
  const slot = SiteConfig.ads.slots[props.placement]
  const canRender = Boolean(SiteConfig.ads.enabled &&
    SiteConfig.ads.provider==="adsense" && consent && inBucket && SiteConfig.ads.clientId && slot)

  useEffect(()=>{
    if(!canRender || !adRef.current || adRef.current.dataset.loaded==="true")return
    window.adsbygoogle ||= []
    window.adsbygoogle.push({})
    adRef.current.dataset.loaded="true"
  },[canRender])

  if(!canRender || !slot)return null
  return (
    <aside aria-label={t("advertisement")} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="border-y border-slate-800 py-4" style={{minHeight:slot.minHeight}}>
        <p className="mb-2 text-center text-xs tracking-[0.16em] text-slate-500 uppercase">
          {t("advertisement")}
        </p>
        <ins ref={adRef} className="adsbygoogle block"
          data-ad-client={SiteConfig.ads.clientId} data-ad-format="auto"
          data-ad-slot={slot.slotId} data-full-width-responsive="true" />
      </div>
    </aside>
  )
}

export function AdSlot(props: { placement: AdPlacement }) {
  if(!SiteConfig.ads.enabled)return null
  if(SiteConfig.ads.provider==="adsterra") {
    return SiteConfig.ads.adsterra?.nativePlacement===props.placement
      ? <AdsterraNativeSlot /> : null
  }
  return <AdsenseSlot placement={props.placement} />
}

function AdsterraGlobalProvider() {
  const allowed=useAdsConsent()
  const scripts=SiteConfig.ads.adsterra
  if(!allowed || !scripts)return null
  return (
    <>
      {scripts.popunderUrl && <Script id="adsterra-popunder" src={scripts.popunderUrl}
        strategy="afterInteractive" />}
      {scripts.socialBarUrl && <Script id="adsterra-social-bar" src={scripts.socialBarUrl}
        strategy="afterInteractive" />}
    </>
  )
}

function ProviderWithConsent() {
  const allowed = useAdsConsent()
  const inBucket = useAdBucket()
  if (!allowed || !inBucket) return null
  if(SiteConfig.ads.provider==="adsterra")return <AdsterraGlobalProvider />
  if(!SiteConfig.ads.clientId)return null
  return <Script id="adsense-script"
    src={"https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client="+SiteConfig.ads.clientId}
    strategy="afterInteractive" crossOrigin="anonymous" />
}

export function AdProvider() {
  if (!SiteConfig.ads.enabled) return null
  return <ProviderWithConsent />
}
