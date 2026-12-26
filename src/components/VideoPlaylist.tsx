"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

export type PlaylistVideo = {
  provider: string
  videoId: string
  title: string
  description?: string
  sourceUrl?: string
  sourceVerified: boolean
  thumbnailUrl?: string
}

export function VideoPlaylist(props: {
  title: string
  videos: PlaylistVideo[]
}) {
  const t = useTranslations("Site")
  const [activeIndex, setActiveIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const activeVideo = props.videos[activeIndex]
  if (!activeVideo) return null
  const thumbnailUrl =
    activeVideo.thumbnailUrl ??
    `https://i.ytimg.com/vi/${activeVideo.videoId}/hqdefault.jpg`

  const selectVideo = (index: number) => {
    setActiveIndex(index)
    setIsPlaying(false)
  }

  const move = (direction: -1 | 1) => {
    selectVideo(
      (activeIndex + direction + props.videos.length) % props.videos.length,
    )
  }

  return (
    <section
      aria-label={props.title}
      className="overflow-hidden rounded-2xl border border-slate-600/80 bg-slate-950 shadow-2xl shadow-slate-950/30"
    >
      <div className="relative aspect-video bg-slate-950">
        {isPlaying ? (
          <iframe
            className="h-full w-full"
            src={`https://www.youtube-nocookie.com/embed/${activeVideo.videoId}?autoplay=1&rel=0`}
            title={activeVideo.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button
            type="button"
            onClick={() => setIsPlaying(true)}
            className="group absolute inset-0 block h-full w-full overflow-hidden text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-brand"
            aria-label={t("play_video", { title: activeVideo.title })}
          >
            <img
              src={thumbnailUrl}
              alt=""
              className="h-full w-full object-cover opacity-75 transition duration-300 group-hover:scale-[1.02] group-hover:opacity-90"
              loading="eager"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/15 to-transparent" />
            <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-4">
              <span>
                <span className="block text-xs font-semibold tracking-[0.16em] text-brand-hover uppercase">
                  {t("official_video")}
                </span>
                <span className="mt-1 block text-lg font-semibold text-white sm:text-xl">
                  {activeVideo.title}
                </span>
              </span>
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-slate-950 shadow-lg transition group-hover:bg-brand-hover">
                <svg
                  aria-hidden="true"
                  className="ml-0.5 h-5 w-5"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
            </span>
          </button>
        )}
      </div>
      {props.videos.length > 1 && (
        <div className="flex items-center gap-2 border-t border-slate-700 bg-slate-900 p-3">
          <button
            type="button"
            onClick={() => move(-1)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-300 transition hover:bg-slate-800 hover:text-brand-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            aria-label={t("previous_video")}
          >
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="m15 18-6-6 6-6"
              />
            </svg>
          </button>
          <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
            {props.videos.map((video, index) => (
              <button
                key={video.videoId}
                type="button"
                onClick={() => selectVideo(index)}
                aria-pressed={index === activeIndex}
                className={`relative h-12 w-20 shrink-0 overflow-hidden rounded-md border transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                  index === activeIndex
                    ? "border-brand ring-1 ring-brand"
                    : "border-slate-600 hover:border-slate-400"
                }`}
              >
                <img
                  src={
                    video.thumbnailUrl ??
                    `https://i.ytimg.com/vi/${video.videoId}/hqdefault.jpg`
                  }
                  alt=""
                  className="h-full w-full object-cover opacity-80"
                  loading="lazy"
                />
                <span className="sr-only">
                  {t("select_video", { title: video.title })}
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => move(1)}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-300 transition hover:bg-slate-800 hover:text-brand-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            aria-label={t("next_video")}
          >
            <svg
              aria-hidden="true"
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="m9 18 6-6-6-6"
              />
            </svg>
          </button>
        </div>
      )}
      {!isPlaying && activeVideo.description && (
        <p className="border-t border-slate-700 bg-slate-900 px-4 py-3 text-sm leading-6 text-slate-300">
          {activeVideo.description}
        </p>
      )}
    </section>
  )
}
