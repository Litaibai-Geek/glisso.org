import { SiteConfig } from "@/config/SiteConfig"

/** Centralized application configuration. */
export const AppConfig = {
  name: SiteConfig.site.name,
  i18n: {
    locales: SiteConfig.i18n.locales,
    defaultLocale: SiteConfig.i18n.defaultLocale,
    localePrefix: SiteConfig.i18n.localePrefix,
  },
}
