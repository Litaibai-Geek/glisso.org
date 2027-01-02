import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import {
  buildEvergreenToolMetadata,
  EvergreenToolPage,
} from "@/components/game/EvergreenToolPage"
import { getSupportedLocale } from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"

type RhythmTrainerPageProps = { params: Promise<{ locale: SupportedLocale }> }

export async function generateMetadata(
  props: RhythmTrainerPageProps,
): Promise<Metadata> {
  const { locale } = await props.params
  return buildEvergreenToolMetadata({ toolKey: "rhythm-trainer", locale })
}

export default async function RhythmTrainerPage(props: RhythmTrainerPageProps) {
  const { locale } = await props.params
  setRequestLocale(getSupportedLocale(locale))
  return <EvergreenToolPage toolKey="rhythm-trainer" locale={locale} />
}
