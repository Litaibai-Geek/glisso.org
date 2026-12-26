import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { ContentCard } from "@/components/ContentCard"
import { AdSlot } from "@/components/AdSlot"
import { getSupportedLocale, SiteConfig } from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"
import {
  absoluteUrl,
  getArticleThumbnail,
  getPublishedEntriesBySection,
  getSection,
  getSectionSeoAlternates,
  getSitePlan,
} from "@/libs/SiteContent"
import { generateBreadcrumbSchema } from "@/utils/JsonLd"
import { Link } from "@/libs/I18nNavigation"

type SectionPageProps = {
  params: Promise<{ locale: SupportedLocale; section: string }>
}

export const dynamicParams = false

export function generateStaticParams(props: {
  params: { locale: SupportedLocale }
}) {
  return getSitePlan(props.params.locale)
    .sections.filter((section) => section.status === "published")
    .map((section) => ({
      section: section.slug,
    }))
}

export async function generateMetadata(
  props: SectionPageProps,
): Promise<Metadata> {
  const { locale, section: sectionSlug } = await props.params
  const t = await getTranslations({
    locale: getSupportedLocale(locale),
    namespace: "Site",
  })
  const section = getSection(sectionSlug, locale)
  if (!section) {
    return { title: t("section_not_found") }
  }

  const metadata = {
    title: section.seoTitle ?? `${section.label} | ${SiteConfig.site.name}`,
    description: section.seoDescription ?? section.purpose,
  }
  return {
    title: metadata.title,
    description: metadata.description,
    alternates: getSectionSeoAlternates(section, locale),
    openGraph: {
      title: metadata.title,
      description: metadata.description,
      type: "website",
    },
  }
}

export default async function SectionPage(props: SectionPageProps) {
  const { locale, section: sectionSlug } = await props.params
  setRequestLocale(getSupportedLocale(locale))
  const t = await getTranslations("Site")
  const section = getSection(sectionSlug, locale)
  if (!section) {
    notFound()
  }
  const entries = getPublishedEntriesBySection(section.slug, locale)
  const breadcrumbSchema = generateBreadcrumbSchema({
    items: [
      { name: t("home"), item: absoluteUrl("/", locale) },
      { name: section.label },
    ],
  })

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 text-[11px] font-medium tracking-[0.12em] text-[#12141A]/55 uppercase">
        <Link href="/" className="hover:text-[#E5484D]">
          {t("home")}
        </Link>
        <span className="px-2">/</span>
        <span className="text-[#12141A]">{section.label}</span>
      </nav>

      <header className="flex flex-col gap-6 border-b border-[#12141A]/15 pb-8 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
            {t("knowledge_base")}
          </p>
          <h1 className="nw-display mt-3 text-4xl font-bold text-[#12141A] sm:text-5xl">
            {section.label}
          </h1>
          <p className="mt-4 text-sm leading-7 text-[#12141A]/65">
            {section.purpose}
          </p>
        </div>
        <Link
          href="/"
          className="nw-chamfer inline-flex shrink-0 items-center justify-center bg-[#12141A] px-6 py-3 text-[11px] font-bold tracking-[0.14em] text-[#F4F5F6] uppercase transition hover:bg-[#FF6B6B] hover:text-[#12141A]"
        >
          Play Glisso Free →
        </Link>
      </header>

      <AdSlot placement="section-after-header" />

      {entries.length > 0 ? (
        <section className="mt-10" aria-labelledby="section-guides-heading">
          <h2
            id="section-guides-heading"
            className="nw-display text-xl font-bold text-[#12141A]"
          >
            {t("section_guides", { section: section.label })}
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {entries.map((entry) => (
              <ContentCard
                key={entry.slug}
                entry={entry}
                thumbnail={getArticleThumbnail(entry, locale)}
              />
            ))}
          </div>
        </section>
      ) : (
        <p className="mt-10 border border-[#12141A]/15 bg-white p-6 text-xs text-[#12141A]/70">
          {t("section_empty")}
        </p>
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
    </div>
  )
}
