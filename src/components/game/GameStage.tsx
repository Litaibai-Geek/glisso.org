"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslations } from "next-intl"
import { PlayableGameCanvas } from "@/components/game/PlayableGamesRegistry"

type ControlItem = {
  key: string
  action: string
}

type GameStageProps = {
  title: string
  kicker?: string
  eyebrow?: string
  subtitle?: string
  stageMode: "iframe" | "component"
  iframeUrl?: string
  componentKey?: string
  aspectRatio?: "16/9" | "4/3" | "16/10"
  controls?: ControlItem[]
  tips?: string[]
  disclaimer?: string
}

const ASPECT_CLASS: Record<"16/9" | "4/3" | "16/10", string> = {
  "16/9": "aspect-video",
  "4/3": "aspect-[4/3]",
  "16/10": "aspect-[16/10]",
}

export function GameStage(props: GameStageProps) {
  const t = useTranslations("GameStage")
  const stageRef = useRef<HTMLDivElement>(null)
  const [resetNonce, setResetNonce] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener("fullscreenchange", onFsChange)
    return () => document.removeEventListener("fullscreenchange", onFsChange)
  }, [])

  const handleFullscreen = async () => {
    const node = stageRef.current
    if (!node) return
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else {
        await node.requestFullscreen()
      }
    } catch {
      // Ignore fullscreen rejection in embedded contexts.
    }
  }

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  const ratioClass = ASPECT_CLASS[props.aspectRatio ?? "16/9"]

  return (
    <section className="brand-hero-glow border-b border-[#12141A]/15">
      <div className="mx-auto max-w-6xl px-0 py-1.5 sm:px-6 sm:py-6 lg:px-8 [@media(max-height:500px)]:py-2">
        <header className="mb-1.5 px-4 text-center sm:mb-4 sm:px-0 [@media(max-height:500px)]:mb-2">
          <p className="hidden text-[10px] font-bold tracking-[0.22em] text-[#E5484D] uppercase sm:block">
            {props.kicker ?? "// 00 — Rhythm Sight-Reading Console"}
          </p>
          <h1 className="nw-display mt-0.5 text-xl font-bold leading-none text-[#12141A] sm:mt-1.5 sm:text-5xl [@media(max-height:500px)]:text-2xl">
            {props.title}
          </h1>
          <p className="mt-1 hidden text-[10px] font-medium tracking-[0.16em] text-[#12141A]/55 uppercase sm:block [@media(max-height:500px)]:mt-1">
            {props.eyebrow ?? "Scrolling 60fps Staff · 7 Classics · UTC Daily · Web Audio"}
          </p>
        </header>

        <div
          ref={stageRef}
          className={`relative mx-auto w-full scroll-mt-16 overflow-hidden rounded-none border-x-0 border-y border-[#12141A] bg-[#12141A] text-[#F4F5F6] shadow-[0_24px_60px_rgba(18,20,26,0.16)] sm:border-x [@media(max-height:500px)]:scroll-mt-2 ${
            props.stageMode === "iframe"
              ? `${ratioClass} min-h-[380px] sm:min-h-[480px]`
              : "flex min-h-[500px] flex-col sm:min-h-[540px] [@media(max-height:500px)]:min-h-[340px]"
          }`}
        >
          {props.stageMode === "iframe" && props.iframeUrl ? (
            <iframe
              key={resetNonce}
              src={props.iframeUrl}
              title={props.title}
              className="h-full w-full border-0"
              allowFullScreen
              loading="eager"
            />
          ) : (
            <PlayableGameCanvas componentKey={props.componentKey} resetNonce={resetNonce} />
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 px-4 sm:px-0">
          <button
            type="button"
            onClick={() => setResetNonce((n) => n + 1)}
            className="rounded-none border border-[#12141A]/20 bg-white/75 px-3.5 py-1.5 text-[10.5px] font-medium tracking-[0.14em] text-[#12141A] uppercase transition hover:bg-[#12141A] hover:text-[#F4F5F6]"
          >
            {t("restart")}
          </button>
          <button
            type="button"
            onClick={handleFullscreen}
            className="rounded-none border border-[#12141A]/20 bg-white/75 px-3.5 py-1.5 text-[10.5px] font-medium tracking-[0.14em] text-[#12141A] uppercase transition hover:bg-[#12141A] hover:text-[#F4F5F6]"
          >
            {isFullscreen ? t("exit_fullscreen") : t("fullscreen")}
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="rounded-none border border-[#12141A]/20 bg-white/75 px-3.5 py-1.5 text-[10.5px] font-medium tracking-[0.14em] text-[#12141A] uppercase transition hover:bg-[#12141A] hover:text-[#F4F5F6]"
          >
            {copied ? t("copied") : t("share")}
          </button>
        </div>

        {props.subtitle && (
          <p className="mx-auto mt-5 max-w-3xl px-4 text-center text-xs leading-6 text-[#12141A]/75 sm:px-0">
            {props.subtitle}
          </p>
        )}

        {((props.controls && props.controls.length > 0) || (props.tips && props.tips.length > 0)) && (
          <div className="mx-4 mt-7 grid gap-px border border-[#12141A]/15 bg-[#12141A]/15 sm:mx-0 md:grid-cols-2">
            {props.controls && props.controls.length > 0 && (
              <div className="bg-[#F4F5F6] p-5">
                <h2 className="nw-display text-sm font-bold tracking-[0.14em] text-[#12141A]">
                  {t("controls")}
                </h2>
                <ul className="mt-3 space-y-2.5 text-xs text-[#12141A]/75">
                  {props.controls.map((item) => (
                    <li key={`${item.key}-${item.action}`} className="flex items-start gap-3">
                      <kbd className="min-w-16 shrink-0 rounded-none bg-[#12141A] px-2 py-0.5 text-center font-mono text-[10px] font-bold tracking-wider text-[#F4F5F6] uppercase">
                        {item.key}
                      </kbd>
                      <span className="leading-5">{item.action}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {props.tips && props.tips.length > 0 && (
              <div className="bg-[#F4F5F6] p-5">
                <h2 className="nw-display text-sm font-bold tracking-[0.14em] text-[#12141A]">
                  {t("tips")}
                </h2>
                <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-5 text-[#12141A]/75">
                  {props.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {props.disclaimer && (
          <p
            data-nosnippet=""
            className="mt-4 px-4 text-center text-[10.5px] tracking-[0.04em] text-[#12141A]/50 sm:px-0"
          >
            {props.disclaimer}
          </p>
        )}
      </div>
    </section>
  )
}
