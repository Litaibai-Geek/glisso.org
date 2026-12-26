"use client"

import { useLocale, useTranslations } from "next-intl"
import type { ChangeEventHandler } from "react"
import { SiteConfig, supportedLocales } from "@/config/SiteConfig"
import type { SupportedLocaleCode } from "@/config/SiteConfig"
import { usePathname, useRouter } from "@/libs/I18nNavigation"

function isSupportedLocale(locale: string): locale is SupportedLocaleCode {
  return SiteConfig.i18n.locales.some((enabled) => enabled === locale)
}

export function LocaleSwitcher() {
  const t = useTranslations("LocaleSwitcher")
  const router = useRouter()
  const pathname = usePathname()
  const locale = useLocale()
  const activeLocales = supportedLocales.filter((item) =>
    SiteConfig.i18n.locales.includes(item.code),
  )

  const handleChange: ChangeEventHandler<HTMLSelectElement> = (event) => {
    const nextLocale = event.target.value
    if (!isSupportedLocale(nextLocale) || nextLocale === locale) return
    const { search, hash } = window.location

    if (process.env.NEXT_PUBLIC_GAME_MODE_STATIC_EXPORT === "1") {
      const prefixPattern = new RegExp(
        "^/(" + supportedLocales.map((item) => item.code).join("|") + ")(?=/|$)",
        "u",
      )
      const unprefixed = window.location.pathname.replace(prefixPattern, "") || "/"
      const nextPath = nextLocale === SiteConfig.i18n.defaultLocale
        ? unprefixed : "/" + nextLocale + unprefixed
      window.location.assign(nextPath + search + hash)
      return
    }

    router.push(pathname + search, { locale: nextLocale, scroll: false })
  }

  if (activeLocales.length <= 1) return null

  return (
    <select
      defaultValue={locale}
      onChange={handleChange}
      className="min-h-11 w-36 border border-slate-300 bg-[#faf8f2] px-3 text-sm font-medium text-slate-900 shadow-sm transition focus:outline focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
      aria-label={t("change_language")}
    >
      {activeLocales.map((item) => (
        <option key={item.code} value={item.code}>{item.label}</option>
      ))}
    </select>
  )
}
