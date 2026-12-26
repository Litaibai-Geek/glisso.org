import type { Metadata } from "next"
import { getTranslations, setRequestLocale } from "next-intl/server"
import { getLocalizedSiteConfig, getSupportedLocale } from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"
import { getContactEmail, getSeoAlternates } from "@/libs/SiteContent"
import { Link } from "@/libs/I18nNavigation"

type ContactPageProps = { params: Promise<{ locale: SupportedLocale }> }

export async function generateMetadata(
  props: ContactPageProps,
): Promise<Metadata> {
  const { locale } = await props.params
  const t = await getTranslations({
    locale: getSupportedLocale(locale),
    namespace: "Site",
  })
  const localizedSiteConfig = getLocalizedSiteConfig(locale)

  return {
    title: localizedSiteConfig.seo.contact.title ?? t("contact_title"),
    description:
      localizedSiteConfig.seo.contact.description ??
      localizedSiteConfig.pages.contact?.description ??
      t("contact_description"),
    alternates: getSeoAlternates("/contact/", locale),
  }
}

export default async function ContactPage(props: ContactPageProps) {
  const { locale } = await props.params
  setRequestLocale(getSupportedLocale(locale))
  const t = await getTranslations("Site")
  const localizedSiteConfig = getLocalizedSiteConfig(locale)
  const page = localizedSiteConfig.pages.contact
  const contactEmail = getContactEmail() ?? "hello@glisso.org"

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="border-b border-[#12141A]/15 pb-8">
        <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
          Support &amp; Corrections
        </p>
        <h1 className="nw-display mt-3 text-4xl font-bold text-[#12141A]">
          {page?.title ?? t("contact_title")}
        </h1>
        <p className="mt-4 text-sm leading-7 text-[#12141A]/65">
          {page?.description ?? t("contact_description")}
        </p>
      </header>

      <div className="article-content mt-8">
        {page?.paragraphs?.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>

      <section className="mt-8 border border-[#12141A]/15 bg-white p-6">
        <h2 className="nw-display text-sm font-bold tracking-[0.14em] text-[#12141A]">
          Helpful details for timing or bug reports
        </h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-xs leading-6 text-[#12141A]/75">
          <li>Browser and operating system (for example Chrome on Windows, Safari on iOS).</li>
          <li>Audio output type: built-in speakers, wired headphones, or Bluetooth headset.</li>
          <li>Your current Studio audio offset (in milliseconds) and timing mode (Standard or Pro Strict).</li>
          <li>The game mode, song title, or guide URL where the issue occurred.</li>
        </ul>
      </section>

      <div className="mt-8 flex flex-wrap items-center gap-5">
        <a
          className="nw-chamfer inline-flex bg-[#12141A] px-6 py-3 text-[11px] font-bold tracking-[0.14em] text-[#F4F5F6] uppercase transition hover:bg-[#FF6B6B] hover:text-[#12141A]"
          href={`mailto:${contactEmail}`}
        >
          Email {contactEmail}
        </a>
        <Link
          href="/privacy/"
          className="text-[11px] font-bold tracking-[0.12em] text-[#E5484D] uppercase underline underline-offset-4 hover:text-[#12141A]"
        >
          Privacy Policy
        </Link>
        <Link
          href="/editorial-policy/"
          className="text-[11px] font-bold tracking-[0.12em] text-[#E5484D] uppercase underline underline-offset-4 hover:text-[#12141A]"
        >
          Editorial Policy
        </Link>
      </div>
    </div>
  )
}
