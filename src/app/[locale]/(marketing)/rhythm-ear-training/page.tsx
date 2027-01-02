import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import {
  buildEvergreenToolMetadata,
  EvergreenToolPage,
} from "@/components/game/EvergreenToolPage"
import { getSupportedLocale } from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"

type RhythmEarTrainingPageProps = { params: Promise<{ locale: SupportedLocale }> }

export async function generateMetadata(
  props: RhythmEarTrainingPageProps,
): Promise<Metadata> {
  const { locale } = await props.params
  return buildEvergreenToolMetadata({ toolKey: "rhythm-ear-training", locale })
}

export default async function RhythmEarTrainingPage(props: RhythmEarTrainingPageProps) {
  const { locale } = await props.params
  setRequestLocale(getSupportedLocale(locale))
  return <EvergreenToolPage toolKey="rhythm-ear-training" locale={locale} />
}
