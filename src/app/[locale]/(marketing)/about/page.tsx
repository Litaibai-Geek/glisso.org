import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import {
  getLocalizedSiteConfig,
  getSupportedLocale,
  SiteConfig,
} from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"
import { getSeoAlternates } from "@/libs/SiteContent"
import { Link } from "@/libs/I18nNavigation"

type AboutPageProps = { params: Promise<{ locale: SupportedLocale }> }

const KEY_FACTS = [
  {
    value: "100% Web Audio",
    label: "Locally synthesized metronome, 4 sound kits, and backing grooves",
  },
  {
    value: "7 Classics",
    label: "Public-domain songs arranged as full 16-bar scrolling tracks",
  },
  {
    value: "4/4 · 3/4 · 6/8",
    label: "Triplets, ties, dotted rhythms, syncopation, and rests",
  },
  {
    value: "Zero Login",
    label: "Local-first progress, streaks, and Bluetooth latency calibration",
  },
]

export async function generateMetadata(
  props: AboutPageProps,
): Promise<Metadata> {
  const { locale } = await props.params
  const t = await getTranslations({
    locale: getSupportedLocale(locale),
    namespace: "Site",
  })
  const localizedSiteConfig = getLocalizedSiteConfig(locale)

  return {
    title:
      localizedSiteConfig.seo.about.title ??
      t("about_title", { name: SiteConfig.site.name }),
    description:
      localizedSiteConfig.seo.about.description ??
      localizedSiteConfig.pages.about?.description ??
      t("about_description"),
    alternates: getSeoAlternates("/about/", locale),
  }
}

export default async function AboutPage(props: AboutPageProps) {
  const { locale } = await props.params
  setRequestLocale(getSupportedLocale(locale))
  const t = await getTranslations("Site")
  const localizedSiteConfig = getLocalizedSiteConfig(locale)
  const page = localizedSiteConfig.pages.about
  const paragraphs = page?.paragraphs ?? [
    page?.description ?? t("about_description"),
  ]

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="border-b border-[#12141A]/15 pb-8">
        <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
          About
        </p>
        <h1 className="nw-display mt-3 text-4xl font-bold text-[#12141A]">
          {page?.title ?? t("about_title", { name: SiteConfig.site.name })}
        </h1>
        {page?.description && (
          <p className="mt-4 text-sm leading-7 text-[#12141A]/65">
            {page.description}
          </p>
        )}
      </header>

      <div className="mt-8 grid gap-px border border-[#12141A]/15 bg-[#12141A]/15 sm:grid-cols-2">
        {KEY_FACTS.map((fact) => (
          <div key={fact.value} className="bg-white p-5">
            <p className="nw-display text-lg font-bold text-[#E5484D]">{fact.value}</p>
            <p className="mt-1.5 text-xs leading-5 text-[#12141A]/70">
              {fact.label}
            </p>
          </div>
        ))}
      </div>

      <div className="article-content mt-8">
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}

        <section>
          <h2>Publisher, engineering &amp; editorial team</h2>
          <p>
            <strong>glisso.org</strong> is independently engineered, published,
            and maintained by <strong>Glisso Studio</strong>, a small
            web-audio and music-education project focused on fast, accessible,
            zero-login browser practice tools. Our application architecture and
            core modules are openly reviewable in the{" "}
            <a
              href="https://github.com/Litaibai-Geek/glisso.org"
              target="_blank"
              rel="noopener noreferrer"
            >
              Glisso public GitHub repository
            </a>
            .
          </p>
          <p>
            Interactive rhythm charts, public-domain song arrangements, and
            timing windows are verified with automated unit tests across our
            12-tick-per-quarter-note engine. Written guides are cross-checked
            against established music-theory and browser standards references
            including Musictheory.net, MDN Web Docs, and the W3C Web Audio API
            Specification before publication.
          </p>
          <p>
            For bug reports, notation corrections, press notes, or policy
            inquiries, reach us directly at{" "}
            <a href="mailto:hello@glisso.org">hello@glisso.org</a> or visit our{" "}
            <Link href="/contact/">Contact</Link>,{" "}
            <Link href="/editorial-policy/">Editorial Policy</Link>,{" "}
            <Link href="/privacy/">Privacy Policy</Link>, and{" "}
            <Link href="/terms/">Terms of Service</Link> pages.
          </p>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-3 border-t border-[#12141A]/15 pt-8">
        <Link
          href="/"
          className="nw-chamfer bg-[#12141A] px-5 py-2.5 text-[11px] font-bold tracking-[0.14em] text-[#F4F5F6] uppercase transition hover:bg-[#FF6B6B] hover:text-[#12141A]"
        >
          Play Glisso Free →
        </Link>
        <Link
          href="/how-to-play/"
          className="rounded-none border border-[#12141A]/25 px-5 py-2.5 text-[11px] font-bold tracking-[0.12em] text-[#12141A] uppercase transition hover:bg-[#12141A] hover:text-[#F4F5F6]"
        >
          How to Play Guides
        </Link>
        <Link
          href="/editorial-policy/"
          className="rounded-none border border-[#12141A]/25 px-5 py-2.5 text-[11px] font-bold tracking-[0.12em] text-[#12141A] uppercase transition hover:bg-[#12141A] hover:text-[#F4F5F6]"
        >
          {t("editorial_title")}
        </Link>
        <Link
          href="/terms/"
          className="rounded-none border border-[#12141A]/25 px-5 py-2.5 text-[11px] font-bold tracking-[0.12em] text-[#12141A] uppercase transition hover:bg-[#12141A] hover:text-[#F4F5F6]"
        >
          Terms of Service
        </Link>
      </div>
    </div>
  )
}
