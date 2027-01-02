import { getSitePlan } from "@/libs/SiteContent"
import { getTranslations } from "next-intl/server"
import { CookieSettingsButton } from "@/components/CookieConsent"
import {
  getSupportedLocale,
  SiteConfig,
} from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"
import { Link } from "@/libs/I18nNavigation"

export async function Footer(props: { locale: SupportedLocale }) {
  const t = await getTranslations({
    locale: getSupportedLocale(props.locale),
    namespace: "Site",
  })
  const footerT = await getTranslations({
    locale: getSupportedLocale(props.locale),
    namespace: "Footer",
  })
  const plan = getSitePlan(props.locale)
  const configuredLocale =
    SiteConfig.localized[getSupportedLocale(props.locale)]
  const currentYear = new Date().getFullYear()
  const navigation =
    configuredLocale?.navigation?.items.length
      ? configuredLocale.navigation.items
      : plan.navigation
  const legalLinks = configuredLocale?.legal?.links ?? [
    { label: footerT("about"), href: "/about/" },
    { label: footerT("contact"), href: "/contact/" },
    { label: footerT("privacy"), href: "/privacy/" },
    {
      label: footerT("editorial_policy"),
      href: "/editorial-policy/",
    },
  ]
  const footerDescription =
    configuredLocale?.legal?.footerDescription ?? footerT("description")
  const cookieSettingsLabel =
    configuredLocale?.legal?.cookieSettingsLabel ??
    footerT("cookie_settings")
  const copyrightSuffix =
    configuredLocale?.legal?.copyrightSuffix ?? footerT("copyright_suffix")

  return (
    <footer className="border-t border-[#12141A]/15 bg-[#F4F5F6] text-[#12141A]/65">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_2fr] lg:px-8">
        <div>
          <h2 className="nw-display text-base font-bold tracking-[0.22em] text-[#12141A]">
            {plan.site.name}
          </h2>
          <p
            data-nosnippet=""
            className="mt-3 max-w-md text-xs leading-6 text-[#12141A]/60"
          >
            {footerDescription}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3">
          <div>
            <h3 className="text-[10px] font-bold tracking-[0.18em] text-[#12141A] uppercase">
              Tools
            </h3>
            <ul className="mt-3 space-y-2 text-[11px]">
              <li>
                <Link href="/" className="transition hover:text-[#E5484D]">
                  Daily Rhythm Game
                </Link>
              </li>
              <li>
                <Link href="/tempo-test/" className="transition hover:text-[#E5484D]">
                  Blind Tempo Test
                </Link>
              </li>
              <li>
                <Link href="/rhythm-trainer/" className="transition hover:text-[#E5484D]">
                  Rhythm Trainer
                </Link>
              </li>
              <li>
                <Link href="/rhythm-ear-training/" className="transition hover:text-[#E5484D]">
                  Rhythm Ear Training
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h3 className="text-[10px] font-bold tracking-[0.18em] text-[#12141A] uppercase">
              {configuredLocale?.navigation?.label ?? footerT("guides")}
            </h3>
            <ul className="mt-3 space-y-2 text-[11px]">
              {navigation.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="transition hover:text-[#E5484D]">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-[10px] font-bold tracking-[0.18em] text-[#12141A] uppercase">
              {t("site")}
            </h3>
            <ul className="mt-3 space-y-2 text-[11px]">
              {legalLinks.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="transition hover:text-[#E5484D]">
                    {item.label}
                  </Link>
                </li>
              ))}
              <li>
                <CookieSettingsButton label={cookieSettingsLabel} />
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="border-t border-[#12141A]/15 px-4 py-5 text-[10px] tracking-[0.14em] text-[#12141A]/55 uppercase sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <span>
            {footerT("copyright", {
              year: currentYear,
              name: plan.site.name,
              suffix: copyrightSuffix,
            })}
          </span>
          <span>GLISSO.ORG · WEB AUDIO RHYTHM STUDIO</span>
        </div>
      </div>
    </footer>
  )
}
