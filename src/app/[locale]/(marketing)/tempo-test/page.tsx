import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import {
  buildEvergreenToolMetadata,
  EvergreenToolPage,
} from "@/components/game/EvergreenToolPage"
import { getSupportedLocale } from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"

type TempoTestPageProps = { params: Promise<{ locale: SupportedLocale }> }

export async function generateMetadata(
  props: TempoTestPageProps,
): Promise<Metadata> {
  const { locale } = await props.params
  return buildEvergreenToolMetadata({ toolKey: "tempo-test", locale })
}

export default async function TempoTestPage(props: TempoTestPageProps) {
  const { locale } = await props.params
  setRequestLocale(getSupportedLocale(locale))
  return <EvergreenToolPage toolKey="tempo-test" locale={locale} />
}
