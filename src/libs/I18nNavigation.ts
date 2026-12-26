"use client"

import { createElement, type ComponentProps } from "react"
import { useLocale } from "next-intl"
import { createNavigation } from "next-intl/navigation"
import { SiteConfig, supportedLocales } from "@/config/SiteConfig"
import { routing } from "./I18nRouting"

const { Link: NextIntlLink, usePathname, useRouter } = createNavigation(routing)
const staticExport = process.env.NEXT_PUBLIC_GAME_MODE_STATIC_EXPORT === "1"

function staticHref(href: string, locale: string): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href
  const prefixes = supportedLocales.map((item) => item.code).join("|")
  const unprefixed = href.replace(new RegExp("^/(" + prefixes + ")(?=/|$)", "u"), "") || "/"
  const target = supportedLocales.some((item) => item.code === locale)
    ? locale : SiteConfig.i18n.defaultLocale
  return target === SiteConfig.i18n.defaultLocale
    ? unprefixed : "/" + target + unprefixed
}

/** Static builds use real anchors, not client routing that depends on Proxy. */
export function Link(props: ComponentProps<typeof NextIntlLink>) {
  const locale = useLocale()
  if (staticExport && typeof props.href === "string") {
    return createElement("a", {
      ...props,
      href: staticHref(props.href, props.locale ?? locale),
      prefetch: undefined,
      locale: undefined,
      replace: undefined,
      scroll: undefined,
    })
  }
  return createElement(NextIntlLink, {
    ...props,
    prefetch: props.prefetch === undefined ? false : props.prefetch,
  })
}

export { usePathname, useRouter }
