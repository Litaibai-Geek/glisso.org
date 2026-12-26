import { setRequestLocale } from "next-intl/server"
import { Footer } from "@/components/Footer"
import { LocaleSwitcher } from "@/components/LocaleSwitcher"
import { MobileNavigation } from "@/components/MobileNavigation"
import { StaticGameSearch } from "@/components/search/StaticGameSearch"
import { getSitePlan } from "@/libs/SiteContent"
import {
  getLocalizedSiteConfig,
  getSupportedLocale,
  SiteConfig,
} from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"
import { Link } from "@/libs/I18nNavigation"

export default async function Layout(props: {
  children: React.ReactNode
  params: Promise<{ locale: SupportedLocale }>
}) {
  const { locale } = await props.params
  setRequestLocale(getSupportedLocale(locale))
  const plan = getSitePlan(locale)
  const localizedSiteConfig = getLocalizedSiteConfig(locale)
  const navigation =
    localizedSiteConfig.navigation.items.length > 0
      ? localizedSiteConfig.navigation.items
      : plan.navigation

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F5F6] text-[#12141A]">
      <header className="sticky top-0 z-50 border-b border-[#12141A]/15 bg-[#F4F5F6]/92 backdrop-blur-md [@media(max-height:500px)]:static">
        <nav className="mx-auto flex h-[60px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-8">
            <Link
              href="/"
              className="nw-display flex shrink-0 items-center gap-2.5 text-[15px] font-bold tracking-[0.22em] text-[#12141A]"
            >
              <span
                aria-hidden="true"
                className="relative inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#12141A]"
              >
                <span className="h-[2px] w-2.5 bg-[#12141A]" />
              </span>
              {SiteConfig.site.name}
            </Link>
            <ul className="hidden min-w-0 items-center gap-6 lg:flex">
              {navigation.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="whitespace-nowrap text-[10.5px] font-medium tracking-[0.16em] text-[#12141A]/60 uppercase transition hover:text-[#12141A]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:block">
              <StaticGameSearch locale={getSupportedLocale(locale)} variant="compact" />
            </div>
            <span className="hidden items-center gap-1.5 border border-[#12141A]/15 px-2.5 py-1 text-[9.5px] font-bold tracking-[0.16em] text-[#12141A]/80 uppercase sm:inline-flex">
              <span className="nw-live-dot" aria-hidden="true" />
              Web Audio
            </span>
            <LocaleSwitcher />
            <MobileNavigation items={navigation} />
          </div>
        </nav>
      </header>

      <main className="flex-1">{props.children}</main>

      <Footer locale={locale} />
    </div>
  )
}
