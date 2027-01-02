import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { getSupportedLocale } from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"
import { getSeoAlternates } from "@/libs/SiteContent"
import { Link } from "@/libs/I18nNavigation"

type TermsPageProps = { params: Promise<{ locale: SupportedLocale }> }

export async function generateMetadata(
  props: TermsPageProps,
): Promise<Metadata> {
  const { locale } = await props.params

  return {
    title: "Terms of Service | Glisso",
    description:
      "Terms of Service for glisso.org covering permitted educational use, public-domain songs, optional leaderboards, shareable links, disclaimers, and contact.",
    alternates: getSeoAlternates("/terms/", locale),
  }
}

export default async function TermsPage(props: TermsPageProps) {
  const { locale } = await props.params
  setRequestLocale(getSupportedLocale(locale))

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="border-b border-[#12141A]/15 pb-8">
        <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
          Legal &amp; Terms
        </p>
        <h1 className="nw-display mt-3 text-4xl font-bold text-[#12141A]">
          Terms of Service
        </h1>
        <p className="mt-4 text-sm leading-7 text-[#12141A]/65">
          Plain-language terms governing your use of glisso.org, our browser
          rhythm sight-reading console, evergreen practice tools, optional
          leaderboards, and shareable performance links.
        </p>
        <p className="mt-2 text-xs font-medium text-[#12141A]/50">
          Effective date: January 2, 2027
        </p>
      </header>

      <div className="article-content mt-8">
        <section>
          <h2>1. Acceptance of these terms</h2>
          <p>
            By accessing or using <strong>glisso.org</strong> (&ldquo;Glisso&rdquo;),
            you agree to be bound by these Terms of Service and our{" "}
            <Link href="/privacy/">Privacy Policy</Link>. Glisso is provided as
            a free, no-account browser web application. If you do not agree with
            these terms, please discontinue use of the site.
          </p>
        </section>

        <section>
          <h2>2. Permitted use and educational scope</h2>
          <p>
            You may use Glisso for personal rhythm training, classroom
            demonstrations, ensemble warm-ups, and music-theory study across
            supported desktop, tablet, and mobile browsers. No paid subscription
            or login is required to play the core console,{" "}
            <Link href="/tempo-test/">Blind Tempo Test</Link>,{" "}
            <Link href="/rhythm-trainer/">Online Rhythm Trainer</Link>, or{" "}
            <Link href="/rhythm-ear-training/">Rhythm Ear Training</Link>{" "}
            modes.
          </p>
          <p>
            Glisso is an independent educational practice tool. It is not
            affiliated with, endorsed by, or an official examination platform
            for ABRSM, RCM, AP Music Theory, or any third-party brand, school,
            or music software vendor.
          </p>
        </section>

        <section>
          <h2>3. Intellectual property and public-domain repertoire</h2>
          <p>
            Original source code, custom TypeScript rhythm engines, SVG
            notation engraving, locally synthesized Web Audio patches, visual
            design, canvas poster layouts, and published guides on glisso.org
            remain the property of Glisso Studio and are maintained transparently
            in our public repository.
          </p>
          <p>
            The seven playable melodies in the Glisso Songbook (<em>Ode to Joy</em>,{" "}
            <em>Jingle Bells</em>, <em>Happy Birthday to You</em>,{" "}
            <em>We Wish You a Merry Christmas</em>, <em>Auld Lang Syne</em>,{" "}
            <em>Greensleeves</em>, and <em>Für Elise</em>) are traditional or
            classical works in the public domain, arranged specifically for
            interactive integer-tick sight-reading practice. You agree not to
            scrape, mirror, reverse-engineer for abuse, frame for misleading
            purposes, or disrupt the availability of glisso.org.
          </p>
        </section>

        <section>
          <h2>4. Optional leaderboards and shareable links</h2>
          <p>
            Submitting a score to the global leaderboard is strictly optional
            and stores only a display nickname, anonymous browser token, score
            and timing metrics, and timestamp. When choosing a nickname, sending
            a playable Musical Greeting Card (<code>#card=</code> /{" "}
            <code>#c=</code>), or sharing a Ghost Duel (<code>#duel=</code>) or
            practice challenge (<code>#challenge=</code>) link, you agree not
            to submit unlawful, hateful, harassing, defamatory, sexually
            explicit, or impersonating text, and not to spoof scores or send
            automated requests to our API endpoints.
          </p>
          <p>
            We reserve the right to filter, moderate, remove, or expire
            leaderboard entries and stored short-link cards that violate these
            rules, appear corrupted, or exceed technical storage limits, without
            prior notice.
          </p>
        </section>

        <section>
          <h2>5. Third-party services, links, and advertising</h2>
          <p>
            Our guides include external links to reputable educational and
            technical documentation such as Musictheory.net, MDN Web Docs, and
            the W3C Web Audio API Specification. We do not control external
            websites and are not responsible for their content or privacy
            practices.
          </p>
          <p>
            If display advertising (including Google AdSense) is enabled on
            glisso.org, third-party vendors may use cookies, web beacons, or
            similar technologies in accordance with their own policies and your
            choices in our footer <strong>Cookie settings</strong> control. Full
            details appear in our <Link href="/privacy/">Privacy Policy</Link>.
          </p>
        </section>

        <section>
          <h2>6. Disclaimer of warranties and limitation of liability</h2>
          <p>
            Glisso is provided on an &ldquo;as is&rdquo; and &ldquo;as
            available&rdquo; basis without warranties of any kind, express or
            implied, including merchantability, fitness for a particular
            purpose, uninterrupted availability, or freedom from browser- or
            device-specific audio timing variance. Hardware speakers, operating
            system audio buffers, and Bluetooth headphones introduce latency
            differences outside our control; use the Studio calibration offset
            to compensate as needed.
          </p>
          <p>
            To the fullest extent permitted by applicable law, Glisso Studio and
            its contributors shall not be liable for any indirect, incidental,
            special, consequential, or punitive damages, or for any loss of
            local browser data, streaks, scores, or exam outcomes arising from
            your use of or inability to use glisso.org.
          </p>
        </section>

        <section>
          <h2>7. Changes to these terms and contact</h2>
          <p>
            We may revise these Terms of Service as new features, modes,
            advertising disclosures, or legal requirements evolve. Updated
            versions are posted directly on this page with a revised effective
            date, and continued use of glisso.org after changes take effect
            indicates acceptance.
          </p>
          <p>
            Questions, abuse reports, or correction requests may be sent to{" "}
            <a href="mailto:hello@glisso.org">hello@glisso.org</a> or through
            our <Link href="/contact/">Contact page</Link>.
          </p>
        </section>
      </div>

      <div className="mt-10 flex flex-wrap gap-3 border-t border-[#12141A]/15 pt-8">
        <Link
          href="/privacy/"
          className="rounded-none border border-[#12141A]/25 px-5 py-2.5 text-[11px] font-bold tracking-[0.12em] text-[#12141A] uppercase transition hover:bg-[#12141A] hover:text-[#F4F5F6]"
        >
          Privacy Policy
        </Link>
        <Link
          href="/about/"
          className="rounded-none border border-[#12141A]/25 px-5 py-2.5 text-[11px] font-bold tracking-[0.12em] text-[#12141A] uppercase transition hover:bg-[#12141A] hover:text-[#F4F5F6]"
        >
          About Glisso
        </Link>
        <Link
          href="/editorial-policy/"
          className="rounded-none border border-[#12141A]/25 px-5 py-2.5 text-[11px] font-bold tracking-[0.12em] text-[#12141A] uppercase transition hover:bg-[#12141A] hover:text-[#F4F5F6]"
        >
          Editorial Policy
        </Link>
        <Link
          href="/contact/"
          className="rounded-none border border-[#12141A]/25 px-5 py-2.5 text-[11px] font-bold tracking-[0.12em] text-[#12141A] uppercase transition hover:bg-[#12141A] hover:text-[#F4F5F6]"
        >
          Contact
        </Link>
      </div>
    </div>
  )
}
