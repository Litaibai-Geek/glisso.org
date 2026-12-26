import { getTranslations } from "next-intl/server"
import { Link } from "@/libs/I18nNavigation"
import { getReviewedGameInfo } from "@/libs/GamePageContent"
import { getPublishedEntries, getSitePlan } from "@/libs/SiteContent"
import type { SupportedLocaleCode } from "@/config/SiteConfig"

export async function HomeGameOverview(props: { locale: SupportedLocaleCode }) {
  const game = getReviewedGameInfo()
  if (!game) return null
  const t = await getTranslations({ locale: props.locale, namespace: "GameHome" })
  const status = {
    unknown: "unknown", upcoming: "upcoming", "early-access": "early_access",
    released: "released",
  } as const

  return (
    <section className="border-b border-[#12141A]/15 bg-[#F4F5F6]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="nw-display text-2xl font-bold text-[#12141A]">{t("overview")}</h2>
        <div className="mt-6 flex flex-wrap gap-px border border-[#12141A]/15 bg-[#12141A]/15 text-xs text-[#12141A]">
          <div className="bg-white px-4 py-3">
            <strong className="block text-[10px] tracking-[0.14em] text-[#12141A]/50 uppercase">{t("game")}</strong>
            <span className="mt-1 block text-base font-bold text-[#12141A]">{game.name}</span>
          </div>
          <div className="bg-white px-4 py-3">
            <strong className="block text-[10px] tracking-[0.14em] text-[#12141A]/50 uppercase">{t("status")}</strong>
            <span className="mt-1 block font-medium">{t(status[game.status])}</span>
          </div>
          {game.platforms.length > 0 && (
            <div className="bg-white px-4 py-3">
              <strong className="block text-[10px] tracking-[0.14em] text-[#12141A]/50 uppercase">{t("platforms")}</strong>
              <span className="mt-1 block font-medium">{game.platforms.join(" · ")}</span>
            </div>
          )}
          {game.lastVerified && (
            <div className="bg-white px-4 py-3">
              <strong className="block text-[10px] tracking-[0.14em] text-[#12141A]/50 uppercase">{t("last_verified")}</strong>
              <time className="mt-1 block font-medium" dateTime={game.lastVerified}>{game.lastVerified}</time>
            </div>
          )}
          {game.officialUrl && (
            <a
              href={game.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="self-center bg-[#12141A] px-4 py-3 font-bold text-[#F4F5F6] uppercase transition hover:bg-[#FF6B6B] hover:text-[#12141A]"
            >
              {t("official_site")}
            </a>
          )}
        </div>
        <div className="mt-5 text-xs text-[#12141A]/60">
          {t("sources")}: {game.sources?.map((source, index) => (
            <span key={source.url}>{index > 0 ? ", " : ""}
              <a className="font-medium text-[#E5484D] underline" href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a>
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

export async function HomeGameHubs(props: { locale: SupportedLocaleCode }) {
  const plan = getSitePlan(props.locale)
  const sections = plan.sections.filter((item) => item.status === "published")
  if (!sections.length) return null
  const published = getPublishedEntries(props.locale)
  const t = await getTranslations({ locale: props.locale, namespace: "GameHome" })

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
        // Archive &amp; Documentation
      </p>
      <h2 className="nw-display mt-2 text-2xl font-bold text-[#12141A] sm:text-3xl">
        {t("browse_guides")}
      </h2>
      <div
        className={`mt-7 grid gap-px border border-[#12141A]/15 bg-[#12141A]/15 ${
          sections.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"
        }`}
      >
        {sections.map((section, idx) => {
          const count = published.filter((item) => item.section === section.slug).length
          return (
            <Link
              key={section.slug}
              href={"/" + section.slug + "/"}
              className="group bg-[#F4F5F6] p-6 transition hover:bg-[#12141A] hover:text-[#F4F5F6]"
            >
              <span className="text-[10px] font-bold tracking-[0.18em] text-[#E5484D] tabular-nums group-hover:text-[#FF6B6B]">
                0{idx + 1}
              </span>
              <h3 className="nw-display mt-2 text-lg font-bold text-[#12141A] group-hover:text-[#F4F5F6]">
                {section.label}
              </h3>
              <p className="mt-2 text-xs leading-6 text-[#12141A]/65 group-hover:text-[#F4F5F6]/70">
                {section.purpose}
              </p>
              {count > 0 && (
                <p className="mt-4 text-[10px] font-bold tracking-[0.14em] text-[#12141A]/50 uppercase group-hover:text-[#FF6B6B]">
                  {t("guides_count", { count })} →
                </p>
              )}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
