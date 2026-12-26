import { defineRouting } from "next-intl/routing"

import { AppConfig } from "@/utils/AppConfig"

export const routing = defineRouting({
  locales: AppConfig.i18n.locales,

  // Static export requires explicit locale routes at build time.
  localePrefix:
    process.env.NEXT_PUBLIC_GAME_MODE_STATIC_EXPORT === "1"
      ? "always"
      : AppConfig.i18n.localePrefix,

  defaultLocale: AppConfig.i18n.defaultLocale,

  localeDetection: false,

  localeCookie: false,
})
