import type { Metadata } from "next"
import { FAQ } from "@/components/FAQ"
import { GameStage } from "@/components/game/GameStage"
import { EVERGREEN_TOOL_SPECS, type EvergreenToolKey } from "@/components/game/evergreenTools"
import { SiteConfig } from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"
import { Link } from "@/libs/I18nNavigation"
import { absoluteUrl, getSeoAlternates } from "@/libs/SiteContent"
import {
  generateBreadcrumbSchema,
  generateFaqSchema,
  generateVideoGameSchema,
} from "@/utils/JsonLd"

/**
 * Builds SEO, OpenGraph, and Twitter metadata for an evergreen tool landing page.
 * @param options Target tool key and active locale.
 * @returns Next.js Metadata object with canonical and social tags.
 */
export function buildEvergreenToolMetadata(options: {
  toolKey: EvergreenToolKey
  locale: SupportedLocale
}): Metadata {
  const spec = EVERGREEN_TOOL_SPECS[options.toolKey]
  const socialImage = SiteConfig.seo.socialImage
    ? absoluteUrl(SiteConfig.seo.socialImage)
    : undefined

  return {
    title: spec.seoTitle,
    description: spec.seoDescription,
    alternates: getSeoAlternates(spec.path, options.locale),
    openGraph: {
      title: spec.seoTitle,
      description: spec.seoDescription,
      url: absoluteUrl(spec.path, options.locale),
      type: "website",
      images: socialImage
        ? [{ url: socialImage, width: 1200, height: 630, alt: spec.h1 }]
        : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: spec.seoTitle,
      description: spec.seoDescription,
      images: socialImage ? [{ url: socialImage, alt: spec.h1 }] : undefined,
    },
  }
}

/**
 * Renders a standalone evergreen tool landing page with playable stage, reference table, FAQ, and internal links.
 * @param props Tool key and active locale.
 * @returns Complete page body JSX with JSON-LD structured data.
 */
export function EvergreenToolPage(props: {
  toolKey: EvergreenToolKey
  locale: SupportedLocale
}) {
  const spec = EVERGREEN_TOOL_SPECS[props.toolKey]
  const socialImage = SiteConfig.seo.socialImage
    ? absoluteUrl(SiteConfig.seo.socialImage)
    : undefined
  const pageUrl = absoluteUrl(spec.path, props.locale)

  const structuredData: Record<string, unknown>[] = [
    generateBreadcrumbSchema({
      items: [
        { name: "Home", item: absoluteUrl("/", props.locale) },
        { name: spec.navLabel, item: pageUrl },
      ],
    }),
    generateVideoGameSchema({
      name: spec.schemaName,
      description: spec.seoDescription,
      url: pageUrl,
      genre: spec.schemaGenre,
      gamePlatform: ["Web Browser", "Mobile Web", "Chromebook"],
      keywords: spec.schemaKeywords,
      featureList: spec.schemaFeatures,
      dateModified: "2027-01-02",
      publisher: {
        name: SiteConfig.site.name,
        url: absoluteUrl("/", props.locale),
        logo: SiteConfig.brand.logo ? absoluteUrl(SiteConfig.brand.logo) : undefined,
      },
      image: socialImage,
    }),
    generateFaqSchema({ items: spec.faqItems }),
  ]

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <GameStage
        title={spec.h1}
        kicker={spec.kicker}
        eyebrow={spec.eyebrow}
        subtitle={spec.subtitle}
        stageMode="component"
        componentKey={spec.componentKey}
        controls={spec.controls}
        tips={spec.tips}
        disclaimer={spec.disclaimer}
      />

      {/* Reference Table Section */}
      <section className="border-b border-[#12141A]/15 bg-white text-[#12141A]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
              {spec.tableKicker}
            </p>
            <h2 className="nw-display mt-2 text-2xl font-bold text-[#12141A] sm:text-3xl">
              {spec.tableHeading}
            </h2>
            <p className="mt-2 text-xs leading-6 text-[#12141A]/70 sm:text-[13px]">
              {spec.tableIntro}
            </p>
          </div>
          <div className="mt-6 overflow-x-auto border border-[#12141A]/20 bg-white">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs tabular-nums">
              <thead>
                <tr className="bg-[#12141A] text-[#F4F5F6]">
                  {spec.tableColumns.map((col) => (
                    <th
                      key={col}
                      className="px-4 py-3 text-[10px] font-bold tracking-[0.14em] uppercase"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#12141A]/12 text-[#12141A]/80">
                {spec.tableRows.map((row) => (
                  <tr key={row[0]} className="transition hover:bg-[#FF6B6B]/8">
                    {row.map((cell, idx) => (
                      <td
                        key={`${row[0]}-${spec.tableColumns[idx] ?? idx}`}
                        className={
                          idx === 0 ? "px-4 py-3 font-bold text-[#12141A]" : "px-4 py-3"
                        }
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="border-b border-white/15 bg-[#12141A] text-[#F4F5F6]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#FF6B6B] uppercase">
              02 // Frequently Asked
            </p>
            <h2 className="nw-display mt-2 text-2xl font-bold text-[#F4F5F6] sm:text-3xl">
              Questions &amp; Practice Tips
            </h2>
          </div>
          <div className="mt-8">
            <FAQ items={spec.faqItems} />
          </div>
        </div>
      </section>

      {/* Related Tools & Guides */}
      <section className="bg-[#F4F5F6] text-[#12141A]">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
            03 // Keep Practicing
          </p>
          <h2 className="nw-display mt-2 text-2xl font-bold text-[#12141A] sm:text-3xl">
            Related Tools &amp; Guides
          </h2>
          <div className="mt-7 grid gap-px border border-[#12141A]/15 bg-[#12141A]/15 sm:grid-cols-2 lg:grid-cols-3">
            {spec.relatedLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group bg-white p-6 transition hover:bg-[#12141A] hover:text-[#F4F5F6]"
              >
                <span className="inline-block border border-[#12141A]/15 px-2 py-0.5 text-[9.5px] font-bold tracking-[0.14em] text-[#E5484D] uppercase group-hover:border-white/20 group-hover:text-[#FF6B6B]">
                  {item.badge}
                </span>
                <h3 className="nw-display mt-3 text-lg font-bold text-[#12141A] group-hover:text-[#F4F5F6]">
                  {item.label}
                </h3>
                <p className="mt-2 text-xs leading-6 text-[#12141A]/65 group-hover:text-[#F4F5F6]/70">
                  {item.description}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
