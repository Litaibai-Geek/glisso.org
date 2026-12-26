"use client"

import { useEffect, useId, useState } from "react"
import { useLocale, useTranslations } from "next-intl"
import { Link } from "@/libs/I18nNavigation"
import { getSupportedLocale } from "@/config/SiteConfig"
import { StaticGameSearch } from "@/components/search/StaticGameSearch"

type NavigationItem = { label: string; href: string }

export function MobileNavigation(props: { items: NavigationItem[] }) {
  const t = useTranslations("Site")
  const locale = getSupportedLocale(useLocale())
  const [isOpen, setIsOpen] = useState(false)
  const menuId = useId()

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false)
    }
    window.addEventListener("keydown", closeOnEscape)
    return () => window.removeEventListener("keydown", closeOnEscape)
  }, [])

  return (
    <div className="relative lg:hidden">
      <button
        type="button"
        aria-controls={menuId}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="inline-flex min-h-9 items-center rounded-none border border-[#12141A]/25 px-2.5 text-sm font-semibold text-[#12141A] transition hover:bg-[#12141A] hover:text-[#F4F5F6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF6B6B]"
      >
        <span className="sr-only">{t("toggle_navigation")}</span>
        <svg
          aria-hidden="true"
          className="h-5 w-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d={isOpen ? "M6 18 18 6M6 6l12 12" : "M4 6h16M4 12h16M4 18h16"}
          />
        </svg>
      </button>
      {isOpen && (
        <div
          id={menuId}
          className="absolute right-0 top-[calc(100%+0.75rem)] z-50 w-72 rounded-none border border-[#12141A]/25 bg-[#F4F5F6] p-3 shadow-2xl"
        >
          <div className="mb-3 md:hidden"><StaticGameSearch locale={locale} variant="compact" inputId="game-search-mobile" /></div>
          <nav aria-label={t("mobile_navigation")}>
            <ul className="space-y-px bg-[#12141A]/10">
              {props.items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className="block bg-[#F4F5F6] px-3 py-2.5 text-xs font-medium tracking-[0.14em] text-[#12141A] uppercase transition hover:bg-[#12141A] hover:text-[#F4F5F6]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </div>
  )
}
