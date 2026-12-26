"use client"

import { useTranslations } from "next-intl"
import { Link } from "@/libs/I18nNavigation"
import type { ArticleThumbnail, ManifestEntry } from "@/libs/SiteContent"

export function ContentCard(props: {
  entry: ManifestEntry
  date?: { label: string; value: string }
  thumbnail?: ArticleThumbnail
}) {
  const t = useTranslations("Site")
  const { entry } = props

  return (
    <article className="group flex flex-col rounded-none border border-[#12141A]/15 bg-[#F4F5F6] p-6 text-[#12141A] transition duration-200 hover:-translate-y-1 hover:border-[#12141A] hover:bg-[#12141A] hover:text-[#F4F5F6]">
      {props.thumbnail && (
        <img
          src={props.thumbnail.src}
          alt={props.thumbnail.alt}
          className="mb-5 aspect-video w-full rounded-none border border-[#12141A]/15 bg-[#12141A] object-cover"
          loading="lazy"
        />
      )}
      <p className="mb-3 text-[10px] font-bold tracking-[0.18em] text-[#E5484D] uppercase group-hover:text-[#FF6B6B]">
        {entry.section}
      </p>
      <h3 className="nw-display text-lg font-bold leading-snug text-[#12141A] group-hover:text-[#F4F5F6]">
        <Link href={entry.url} className="transition hover:text-[#FF6B6B]">
          {entry.title}
        </Link>
      </h3>
      <p className="mt-3 line-clamp-3 flex-1 text-xs leading-6 text-[#12141A]/65 group-hover:text-[#F4F5F6]/70">
        {entry.playerQuestion}
      </p>
      {props.date && (
        <time
          dateTime={props.date.value}
          className="mt-4 block text-[10px] font-medium tracking-[0.12em] text-[#12141A]/50 uppercase group-hover:text-[#F4F5F6]/50"
        >
          {props.date.label} {props.date.value}
        </time>
      )}
      <Link
        href={entry.url}
        className="mt-5 inline-flex text-[11px] font-bold tracking-[0.14em] text-[#12141A] uppercase underline underline-offset-4 transition group-hover:text-[#FF6B6B]"
      >
        {t("read_guide")} →
      </Link>
    </article>
  )
}
