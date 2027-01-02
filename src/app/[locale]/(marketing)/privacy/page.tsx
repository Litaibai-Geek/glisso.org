import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { getLocalizedSiteConfig, getSupportedLocale } from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"
import { getSeoAlternates } from "@/libs/SiteContent"
import { Link } from "@/libs/I18nNavigation"

type PrivacyPageProps = { params: Promise<{ locale: SupportedLocale }> }

export async function generateMetadata(
  props: PrivacyPageProps,
): Promise<Metadata> {
  const { locale } = await props.params
  const t = await getTranslations({
    locale: getSupportedLocale(locale),
    namespace: "Site",
  })
  const localizedSiteConfig = getLocalizedSiteConfig(locale)

  return {
    title: localizedSiteConfig.seo.privacy.title ?? t("privacy_title"),
    description:
      localizedSiteConfig.seo.privacy.description ??
      localizedSiteConfig.pages.privacy?.description ??
      t("privacy_description"),
    alternates: getSeoAlternates("/privacy/", locale),
  }
}

export default async function PrivacyPage(props: PrivacyPageProps) {
  const { locale } = await props.params
  setRequestLocale(getSupportedLocale(locale))
  const t = await getTranslations("Site")
  const page = getLocalizedSiteConfig(locale).pages.privacy
  const paragraphs = page?.paragraphs ?? [
    page?.description ?? t("privacy_description"),
  ]

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="border-b border-[#12141A]/15 pb-8">
        <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
          Trust &amp; Privacy
        </p>
        <h1 className="nw-display mt-3 text-4xl font-bold text-[#12141A]">
          {page?.title ?? t("privacy_title")}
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

        <section data-privacy-section="information">
          <h2>Information we process</h2>
          <p>
            Glisso is served as static HTML, CSS, and JavaScript from edge
            hosting. Our hosting and security providers may process standard
            technical logs such as IP address, browser user agent, requested
            URL, and timestamp to deliver, secure, and troubleshoot the site. If
            you email us voluntarily, we use your message solely to respond and
            resolve your request.
          </p>
        </section>

        <section data-privacy-section="storage">
          <h2>Local browser storage and cookies</h2>
          <p>
            Because Glisso requires no account or login, gameplay history stays
            on your device. We store non-personal state in browser{" "}
            <code>localStorage</code> under <code>glisso_profile_v2</code> (with
            one-time migration from legacy key{" "}
            <code>glisso_daily_stats_v1</code>) to preserve Daily Jam streaks,
            song bests, skill breakdown stats, Studio sound preferences, and
            your Bluetooth audio latency offset. A necessary consent preference
            cookie remembers your privacy choice. Clearing site data in your
            browser removes all stored progress immediately.
          </p>
        </section>

        <section data-privacy-section="audio">
          <h2>Synthesized Web Audio and zero microphone access</h2>
          <p>
            Glisso never requests microphone permissions, never captures ambient
            audio, and never uploads audio recordings. Every metronome click,
            drum fill, backing groove, and melody tone is synthesized locally in
            real time via the browser&apos;s Web Audio API.
          </p>
        </section>

        <section data-privacy-section="leaderboard">
          <h2>Optional global leaderboard</h2>
          <p>
            Submitting a score to the Glisso global leaderboard is strictly
            opt-in. When you choose to submit a run, we store only your chosen
            display nickname, an anonymous random browser token (
            <code>playerToken</code>) so you can update your personal best, the
            board/song key, score, accuracy, timing mode (Standard or Pro
            Strict), average millisecond error, and submission timestamp in
            Cloudflare D1. We do not collect emails, accounts, or audio
            recordings for leaderboard rankings.
          </p>
        </section>

        <section data-privacy-section="optional-services">
          <h2>Optional analytics and future advertising</h2>
          <p>
            In the European Economic Area (EEA), the United Kingdom, and
            Switzerland, optional analytics scripts remain disabled unless you
            explicitly accept them via the privacy banner. In other regions
            (including the United States), analytics with advertising storage
            disabled may run by default to help measure performance and gameplay
            trends, and you can opt out at any time through{" "}
            <strong>Cookie settings</strong>. Glisso currently runs with
            display advertising disabled to prioritize playability and fast page
            loads. If advertising is enabled in the future (including Google
            AdSense), ad scripts will respect your Cookie settings consent
            choice and may apply limited traffic-ratio gating so most visitors
            keep a lightweight practice experience.
          </p>
        </section>

        <section data-privacy-section="third-party-advertising">
          <h2>Third-party advertising, cookies, and web beacons</h2>
          <p>
            When display advertising is enabled on glisso.org, third-party
            vendors, including Google, use cookies, web beacons, and similar
            identifiers to serve ads based on a visitor&apos;s prior visits to
            this website or other websites. Google&apos;s use of advertising
            cookies enables Google and its partners to serve personalized or
            non-personalized ads to visitors based on their visit to glisso.org
            and/or other sites on the Internet.
          </p>
          <p>
            Visitors may opt out of personalized advertising at any time by
            visiting{" "}
            <a
              href="https://adssettings.google.com/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google Ads Settings
            </a>{" "}
            or{" "}
            <a
              href="https://www.aboutads.info/choices/"
              target="_blank"
              rel="noopener noreferrer"
            >
              YourAdChoices (aboutads.info)
            </a>
            . To learn more about how Google uses information from partner sites
            and apps, visit{" "}
            <a
              href="https://policies.google.com/technologies/ads"
              target="_blank"
              rel="noopener noreferrer"
            >
              Google Privacy &amp; Terms — Advertising
            </a>
            . You can also manage or withdraw your consent preferences on
            glisso.org at any time via <strong>Cookie settings</strong> in the
            footer.
          </p>
        </section>

        <section data-privacy-section="consent">
          <h2>Consent and your choices</h2>
          <p>
            We determine regional consent defaults at the edge using your
            request country code (without storing your IP address in analytics).
            In the EEA, UK, and Switzerland, optional analytics and future
            advertising storage stay off until you opt in. Elsewhere, you can
            update or withdraw analytics permission at any time via{" "}
            <strong>Cookie settings</strong> in the footer. For privacy
            inquiries or correction requests, please visit the{" "}
            <Link href="/contact/">Contact page</Link>.
          </p>
        </section>

        <section data-privacy-section="changes">
          <h2>Changes to this policy</h2>
          <p>
            We update this policy whenever site features, analytics, advertising
            configuration, or legal requirements change. Last updated: January
            2, 2027.
          </p>
        </section>
      </div>
    </div>
  )
}
