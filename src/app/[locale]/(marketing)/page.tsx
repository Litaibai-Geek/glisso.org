import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { ContentCard } from "@/components/ContentCard"
import { FAQ } from "@/components/FAQ"
import { VideoPlaylist } from "@/components/VideoPlaylist"
import { AdSlot } from "@/components/AdSlot"
import { StaticGameSearch } from "@/components/search/StaticGameSearch"
import { HomeGameOverview, HomeGameHubs } from "@/components/game/HomeGameModules"
import { GameStage } from "@/components/game/GameStage"
import { GlissoHomeReference } from "@/components/game/GlissoHomeReference"
import { RelatedGamesGrid } from "@/components/game/RelatedGamesGrid"
import {
  getLocalizedSiteConfig,
  getSupportedLocale,
  SiteConfig,
} from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"
import {
  absoluteUrl,
  articleDate,
  getArticle,
  getArticleThumbnail,
  getEntriesBySlug,
  getPublishedEntriesBySection,
  getSeoAlternates,
  getSitePlan,
} from "@/libs/SiteContent"
import {
  generateFaqSchema,
  generateOrganizationSchema,
  generateVideoGameSchema,
  generateWebSiteSchema,
} from "@/utils/JsonLd"
import { Link } from "@/libs/I18nNavigation"

type IndexPageProps = { params: Promise<{ locale: SupportedLocale }> }

export async function generateMetadata(
  props: IndexPageProps,
): Promise<Metadata> {
  const { locale } = await props.params
  const plan = getSitePlan(locale)
  const localizedSiteConfig = getLocalizedSiteConfig(locale)
  const title =
    localizedSiteConfig.seo.home.title ??
    plan.site.seoTitle ??
    `${SiteConfig.site.name} | ${plan.site.topic}`
  const description =
    localizedSiteConfig.seo.home.description ??
    plan.site.seoDescription ??
    (SiteConfig.site.description || plan.site.description)
  const socialImage = SiteConfig.seo.socialImage
    ? absoluteUrl(SiteConfig.seo.socialImage)
    : undefined
  const socialImageAlt =
    "Glisso daily rhythm sight reading game console with a 60fps scrolling 5-line staff and Web Audio waveform"
  return {
    title,
    description,
    alternates: getSeoAlternates("/", locale),
    openGraph: {
      title,
      description,
      url: absoluteUrl("/", locale),
      type: "website",
      images: socialImage
        ? [{ url: socialImage, width: 1200, height: 630, alt: socialImageAlt }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: socialImage ? [{ url: socialImage, alt: socialImageAlt }] : undefined,
    },
  }
}

export default async function Index(props: IndexPageProps) {
  const { locale } = await props.params
  const localeCode = getSupportedLocale(locale)
  setRequestLocale(localeCode)
  const t = await getTranslations("Site")
  const tGameStage = await getTranslations("GameStage")
  const plan = getSitePlan(locale)
  const heroPlaylist = plan.homepage.modules.find(
    (module) =>
      module.type === "video-playlist" &&
      module.placement === "hero" &&
      module.videos?.length,
  )
  const gameStageModule = plan.homepage.modules.find(
    (module) => module.type === "game-stage",
  )
  const socialImage = SiteConfig.seo.socialImage
    ? absoluteUrl(SiteConfig.seo.socialImage)
    : undefined
  const disambiguatingDescription =
    "Independent, 100% free, zero-login, zero-microphone browser rhythm sight reading game and Blind Tempo Test at glisso.org using keyboard or touch input (not a paid subscription or microphone-based instrument platform)."
  const structuredData: Record<string, unknown>[] = [
    generateWebSiteSchema({
      name: SiteConfig.site.name,
      url: absoluteUrl("/", locale),
    }),
    generateOrganizationSchema({
      name: SiteConfig.site.name,
      url: absoluteUrl("/", locale),
      logo: SiteConfig.brand.logo
        ? absoluteUrl(SiteConfig.brand.logo)
        : undefined,
      sameAs: ["https://github.com/Litaibai-Geek/glisso.org"],
      disambiguatingDescription,
    }),
  ]
  if (gameStageModule) {
    structuredData.push(
      generateVideoGameSchema({
        name: gameStageModule.title ?? plan.site.topic,
        alternateName: "Glisso Daily Rhythm Sight Reading Game",
        description:
          gameStageModule.description ??
          plan.site.seoDescription ??
          SiteConfig.site.description,
        disambiguatingDescription,
        url: absoluteUrl("/", locale),
        genre: "Rhythm / Music Education",
        gamePlatform: ["Web Browser", "Mobile Web", "Chromebook"],
        keywords:
          "glisso, glisso daily, glisso game, daily rhythm game, rhythm sight reading game, blind tempo test, rhythm trainer, scrolling sheet music game",
        featureList: [
          "60fps horizontal scrolling 5-line SVG staff with a fixed golden hit-line and zoomed mobile portrait view",
          "7 classic public-domain songs shareable as playable Musical Greeting Cards",
          "UTC-seeded Daily Jam challenge with 7-day archive and Ghost Duels",
          "4/4, 3/4, and 6/8 time signatures with triplets, ties, dotted rhythms, and rests",
          "16-beat Blind Tempo Test to diagnose rushing or dragging",
          "Echo Jam call-and-response ear training and Endless survival mode",
          "Standard (±70ms) and Pro Strict (±42ms) millisecond timing windows",
          "5-second Studio audio latency calibration for Bluetooth headphones",
          "Downloadable 1080×1920 (9:16 TikTok/Reels) and 1200×675 (16:9 X/Reddit) PNG score posters with one-tap X, Reddit, WhatsApp, and TikTok sharing",
        ],
        dateModified: plan.site.generatedAt?.slice(0, 10) ?? "2026-12-27",
        publisher: {
          name: SiteConfig.site.name,
          url: absoluteUrl("/", locale),
          logo: SiteConfig.brand.logo
            ? absoluteUrl(SiteConfig.brand.logo)
            : undefined,
        },
        image: socialImage,
      }),
    )
  }
  const faqModule = plan.homepage.modules.find(
    (module) => module.type === "faq" && module.faqItems?.length,
  )
  if (faqModule?.faqItems?.length) {
    structuredData.push(generateFaqSchema({ items: faqModule.faqItems }))
  }

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      {plan.homepage.modules.map((module, index) => {
        if (module.type === "hero") {
          return (
            <div key={`${module.type}-${index}`}>
              <section className="brand-hero-glow border-b border-slate-700">
                <div
                  className={`mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 ${
                    heroPlaylist
                      ? "lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(22rem,0.8fr)] lg:items-center lg:gap-12"
                      : ""
                  }`}
                >
                  <div>
                    {module.kicker && (
                      <p className="text-sm font-semibold tracking-[0.2em] text-brand uppercase">
                        {module.kicker}
                      </p>
                    )}
                    <h1 className="mt-4 max-w-4xl text-5xl font-bold tracking-tight text-white sm:text-6xl">
                      {module.title}
                    </h1>
                    {module.description && (
                      <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-300">
                        {module.description}
                      </p>
                    )}
                    <div className="mt-9 flex flex-wrap gap-4">
                      {module.primaryCta && (
                        <Link
                          href={module.primaryCta.href}
                          className="rounded-lg bg-brand px-5 py-3 font-semibold text-slate-950 transition hover:bg-brand-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                          {module.primaryCta.label}
                        </Link>
                      )}
                      {module.secondaryCta && (
                        <Link
                          href={module.secondaryCta.href}
                          className="rounded-lg border border-slate-500 px-5 py-3 font-semibold text-white transition hover:border-brand hover:text-brand-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                          {module.secondaryCta.label}
                        </Link>
                      )}
                    </div>
                  </div>
                  {heroPlaylist?.videos && (
                    <div className="mt-10 lg:mt-0">
                      <VideoPlaylist
                        title={heroPlaylist.title ?? t("official_videos")}
                        videos={heroPlaylist.videos}
                      />
                    </div>
                  )}
                </div>
              </section>
              <AdSlot placement="home-after-hero" />
            </div>
          )
        }

        if (module.type === "game-stage") {
          return (
            <div key={`${module.type}-${index}`}>
              <GameStage
                title={module.title ?? plan.site.topic}
                subtitle={module.description}
                stageMode={module.stageMode ?? "component"}
                iframeUrl={module.iframeUrl}
                componentKey={module.componentKey}
                aspectRatio={module.aspectRatio}
                controls={module.controls}
                tips={module.tips}
                disclaimer={module.disclaimer}
              />
              <AdSlot placement="home-after-hero" />
              <GlissoHomeReference />
            </div>
          )
        }

        if (module.type === "related-games" && module.gameCards?.length) {
          return (
            <RelatedGamesGrid
              key={`${module.type}-${index}`}
              title={module.title ?? tGameStage("related_games")}
              cards={module.gameCards}
            />
          )
        }

        if (module.type === "search") {
          return (
            <section key={`search-${index}`} className="border-b border-slate-700 bg-slate-800/30 px-4 py-9 sm:px-6">
              <StaticGameSearch locale={localeCode} />
            </section>
          )
        }

        if (module.type === "game-overview") {
          return <HomeGameOverview key={`overview-${index}`} locale={localeCode} />
        }

        if (module.type === "game-hubs") {
          return <HomeGameHubs key={`hubs-${index}`} locale={localeCode} />
        }

        if (module.type === "quick-links" && module.items?.length) {
          return (
            <section
              key={`${module.type}-${index}`}
              className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
            >
              <h2 className="text-3xl font-bold text-white">{module.title}</h2>
              <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {module.items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="rounded-xl border border-slate-700 bg-slate-800/60 p-5 transition hover:border-brand"
                  >
                    <h3 className="font-semibold text-white">{item.label}</h3>
                    <p className="mt-2 text-sm text-slate-300">
                      {item.description}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )
        }

        if (module.type === "featured" && module.slugs?.length) {
          const entries = getEntriesBySlug(module.slugs, locale)
          if (!entries.length) return null
          const featuredEntries = entries
            .map((entry) => ({
              entry,
              thumbnail: getArticleThumbnail(entry, locale),
            }))
            .sort(
              (left, right) =>
                Number(Boolean(right.thumbnail)) -
                Number(Boolean(left.thumbnail)),
            )
            .slice(0, module.limit ?? 8)
          return (
            <section
              key={`${module.type}-${index}`}
              className="border-b border-[#12141A]/15 bg-[#F4F5F6]"
            >
              <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
                  06 // Guides &amp; Calibration
                </p>
                <h2 className="nw-display mt-2 text-2xl font-bold text-[#12141A] sm:text-3xl">
                  {module.title}
                </h2>
                {module.description && (
                  <p className="mt-2 max-w-3xl text-xs leading-6 text-[#12141A]/65">
                    {module.description}
                  </p>
                )}
                <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {featuredEntries.map(({ entry, thumbnail }) => (
                    <ContentCard
                      key={entry.slug}
                      entry={entry}
                      thumbnail={thumbnail}
                    />
                  ))}
                </div>
              </div>
            </section>
          )
        }

        if (module.type === "latest" && module.section) {
          const datedEntries = getPublishedEntriesBySection(
            module.section,
            locale,
          )
            .map((entry) => {
              const article = getArticle(entry, locale)
              const date =
                article?.frontmatter.lastVerified ??
                (article ? articleDate(article) : undefined)
              const label = article?.frontmatter.lastVerified
                ? t("last_verified")
                : t("updated")
              return {
                entry,
                date: date ? { label, value: date } : undefined,
                thumbnail: getArticleThumbnail(entry, locale),
              }
            })
            .sort(
              (left, right) =>
                Number(Boolean(right.thumbnail)) -
                Number(Boolean(left.thumbnail)),
            )
            .slice(0, module.limit ?? 4)
          if (!datedEntries.length) return null
          return (
            <section
              key={`${module.type}-${index}`}
              className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
            >
              <h2 className="text-3xl font-bold text-white">{module.title}</h2>
              {module.description && (
                <p className="mt-3 text-slate-300">{module.description}</p>
              )}
              <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                {datedEntries.map(({ entry, date, thumbnail }) => (
                  <ContentCard
                    key={entry.slug}
                    entry={entry}
                    date={date}
                    thumbnail={thumbnail}
                  />
                ))}
              </div>
            </section>
          )
        }

        if (module.type === "faq" && module.faqItems?.length) {
          return (
            <section
              key={`${module.type}-${index}`}
              className="border-b border-white/15 bg-[#12141A] text-[#F4F5F6]"
            >
              <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-3xl">
                  <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#FF6B6B] uppercase">
                    07 // Frequently Asked
                  </p>
                  <h2 className="nw-display mt-2 text-2xl font-bold text-[#F4F5F6] sm:text-3xl">
                    {module.title}
                  </h2>
                  {module.description && (
                    <p className="mt-2 text-xs leading-6 text-[#F4F5F6]/65">{module.description}</p>
                  )}
                </div>
                <div className="mt-8">
                  <FAQ items={module.faqItems} />
                </div>
              </div>
            </section>
          )
        }

        if (
          module.type === "video" &&
          module.provider === "youtube" &&
          module.videoId &&
          module.sourceVerified
        ) {
          return (
            <section
              key={`${module.type}-${index}`}
              className="border-y border-slate-700 bg-slate-800/35"
            >
              <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
                <h2 className="text-3xl font-bold text-white">
                  {module.title}
                </h2>
                {module.description && (
                  <p className="mt-3 text-slate-300">{module.description}</p>
                )}
                <div className="mt-7 aspect-video overflow-hidden rounded-xl border border-slate-700">
                  <iframe
                    className="h-full w-full"
                    src={`https://www.youtube-nocookie.com/embed/${module.videoId}`}
                    title={module.title}
                    allowFullScreen
                  />
                </div>
              </div>
            </section>
          )
        }
        if (
          module.type === "video-playlist" &&
          module.placement !== "hero" &&
          module.videos?.length
        ) {
          return (
            <section
              key={`${module.type}-${index}`}
              className="border-y border-slate-700 bg-slate-800/35"
            >
              <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
                <VideoPlaylist
                  title={module.title ?? t("official_videos")}
                  videos={module.videos}
                />
              </div>
            </section>
          )
        }
        return null
      })}
    </div>
  )
}
