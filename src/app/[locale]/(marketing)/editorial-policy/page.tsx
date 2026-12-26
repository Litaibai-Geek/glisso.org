import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { getLocalizedSiteConfig, getSupportedLocale } from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"
import { getSeoAlternates } from "@/libs/SiteContent"
import { Link } from "@/libs/I18nNavigation"

type EditorialPolicyPageProps = { params: Promise<{ locale: SupportedLocale }> }

export async function generateMetadata(
  props: EditorialPolicyPageProps,
): Promise<Metadata> {
  const { locale } = await props.params
  const t = await getTranslations({
    locale: getSupportedLocale(locale),
    namespace: "Site",
  })
  const localizedSiteConfig = getLocalizedSiteConfig(locale)

  return {
    title:
      localizedSiteConfig.seo.editorialPolicy.title ?? t("editorial_title"),
    description:
      localizedSiteConfig.seo.editorialPolicy.description ??
      localizedSiteConfig.pages.editorialPolicy?.description ??
      t("editorial_description"),
    alternates: getSeoAlternates("/editorial-policy/", locale),
  }
}

export default async function EditorialPolicyPage(
  props: EditorialPolicyPageProps,
) {
  const { locale } = await props.params
  setRequestLocale(getSupportedLocale(locale))
  const t = await getTranslations("Site")
  const page = getLocalizedSiteConfig(locale).pages.editorialPolicy
  const paragraphs = page?.paragraphs ?? [
    page?.description ?? t("editorial_description"),
  ]

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="border-b border-[#12141A]/15 pb-8">
        <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
          Standards &amp; Verification
        </p>
        <h1 className="nw-display mt-3 text-4xl font-bold text-[#12141A]">
          {page?.title ?? t("editorial_title")}
        </h1>
        {page?.description && (
          <p className="mt-4 text-sm leading-7 text-[#12141A]/65">
            {page.description}
          </p>
        )}
      </header>

      <div className="article-content mt-8">
        {paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}

        <section>
          <h2>Independence and original code</h2>
          <p>
            Every interactive component on glisso.org — including the 12-tick
            integer rhythm engine, 60fps horizontal scrolling SVG staff, Web
            Audio scheduler, Ghost Duel encoder, Musical Greeting Card renderer,
            and canvas share posters — is authored specifically for Glisso. We
            do not clone, scrape, iframe, or redistribute third-party games or
            proprietary audio samples.
          </p>
        </section>

        <section>
          <h2>Public-domain songbook standards</h2>
          <p>
            Playable songs in the Glisso songbook are restricted to traditional
            and classical compositions in the public domain, such as Beethoven&apos;s{" "}
            <em>Ode to Joy</em>, <em>Jingle Bells</em>, <em>Happy Birthday to You</em>,{" "}
            <em>Greensleeves</em>, and <em>Für Elise</em>. Each arrangement is
            verified against bar-length totals and integer-tick timing rules by
            automated unit tests.
          </p>
        </section>

        <section>
          <h2>Verified references</h2>
          <p>
            Our guides rely on widely accepted, publicly accessible music
            theory and browser standards documentation:
          </p>
          <ul>
            <li>
              <a
                href="https://www.musictheory.net/lessons/02"
                target="_blank"
                rel="noopener noreferrer"
              >
                Musictheory.net — Note Duration
              </a>{" "}
              (and related lessons on rests, dots, ties, and time signatures)
            </li>
            <li>
              <a
                href="https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API"
                target="_blank"
                rel="noopener noreferrer"
              >
                MDN Web Docs — Web Audio API
              </a>
            </li>
            <li>
              <a
                href="https://www.w3.org/TR/webaudio/"
                target="_blank"
                rel="noopener noreferrer"
              >
                W3C Web Audio API Specification
              </a>
            </li>
          </ul>
        </section>

        <section>
          <h2>Advertising separation and corrections</h2>
          <p>
            Display advertising is currently turned off sitewide. If optional
            ads are enabled in the future, they will be clearly labeled and kept
            strictly separate from editorial guidance, song arrangements, and
            timing evaluation. To report an error or suggest a correction, reach
            us through the <Link href="/contact/">Contact page</Link>.
          </p>
        </section>
      </div>
    </div>
  )
}
