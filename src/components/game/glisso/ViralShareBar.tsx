"use client"

import { useState } from "react"
import { copyCanvasImage, downloadCanvasPng } from "./shareCardCanvas"
import {
  buildPlatformShareUrls,
  copyTextSafe,
  sharePosterNative,
  type ShareBundle,
} from "./viralShare"
import { trackGameEvent } from "./glissoAnalytics"

type PosterRatio = "9:16" | "16:9"

type ViralShareBarProps = {
  bundle: ShareBundle
  hash?: string
  compact?: boolean
  renderVerticalPoster?: () => HTMLCanvasElement
  renderLandscapePoster?: () => HTMLCanvasElement
  copyLabel?: string
  primaryAction?: React.ReactNode
  secondaryAction?: React.ReactNode
  shareLabel?: string
  extraShareContent?: React.ReactNode
  defaultExpanded?: boolean
  onShareOpen?: () => void
  shareStatusHint?: string
  quickCopyLabel?: string
  /** Custom handler for the one-tap copy button; caller is responsible for tracking share_click when supplied. */
  onQuickCopy?: () => Promise<boolean | string | void> | void
}

/** Reusable multi-platform viral share bar supporting X, Reddit, WhatsApp, and 9:16 TikTok posters. */
export function ViralShareBar(props: ViralShareBarProps) {
  const [shareOpen, setShareOpen] = useState(Boolean(props.defaultExpanded))
  const [toast, setToast] = useState<string | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewSrc, setPreviewSrc] = useState<string | null>(null)
  const [previewRatio, setPreviewRatio] = useState<PosterRatio>("9:16")

  const hasVertical = Boolean(props.renderVerticalPoster)
  const hasLandscape = Boolean(props.renderLandscapePoster)
  const hasPoster = hasVertical || hasLandscape

  const origin = typeof window !== "undefined" ? window.location.origin : "https://glisso.org"
  const pathname = typeof window !== "undefined" ? window.location.pathname : "/"
  const intentUrls = buildPlatformShareUrls({
    bundle: props.bundle,
    origin,
    pathname,
    hash: props.hash,
  })

  const showToast = (message: string) => {
    setToast(message)
    window.setTimeout(() => setToast((cur) => (cur === message ? null : cur)), 2600)
  }

  const buildCanvas = (targetRatio: PosterRatio): HTMLCanvasElement | null => {
    if (targetRatio === "9:16" && props.renderVerticalPoster) {
      return props.renderVerticalPoster()
    }
    if (targetRatio === "16:9" && props.renderLandscapePoster) {
      return props.renderLandscapePoster()
    }
    return props.renderVerticalPoster?.() ?? props.renderLandscapePoster?.() ?? null
  }

  const filenameFor = (targetRatio: PosterRatio) =>
    `${props.bundle.filenameBase}-${targetRatio === "9:16" ? "9x16" : "16x9"}.png`

  const openPreview = (targetRatio: PosterRatio = "9:16") => {
    const canvas = buildCanvas(targetRatio)
    if (!canvas) return
    setPreviewRatio(targetRatio)
    setPreviewSrc(canvas.toDataURL("image/png"))
    setPreviewOpen(true)
  }

  const handleTikTokAction = async () => {
    trackGameEvent("share_click", { channel: "tiktok", context: props.bundle.filenameBase })
    const canvas = buildCanvas("9:16")
    if (!canvas) {
      const ok = await copyTextSafe(props.bundle.tiktokCaption)
      if (ok) showToast("TikTok caption copied!")
      return
    }
    const copiedCaption = await copyTextSafe(props.bundle.tiktokCaption)
    const outcome = await sharePosterNative({
      canvas,
      filename: filenameFor("9:16"),
      title: props.bundle.headline,
      text: props.bundle.tiktokCaption,
      url: props.bundle.url,
    })
    if (outcome === "shared") {
      showToast(copiedCaption ? "Shared + caption copied!" : "Shared 9:16 poster!")
    } else {
      showToast(copiedCaption ? "9:16 PNG saved + caption copied!" : "9:16 PNG saved!")
    }
  }

  const handleDownload = (targetRatio: PosterRatio) => {
    trackGameEvent("share_click", { channel: "download_png", context: props.bundle.filenameBase })
    const canvas = buildCanvas(targetRatio)
    if (!canvas) return
    downloadCanvasPng(canvas, filenameFor(targetRatio))
    showToast(`${targetRatio} PNG saved!`)
  }

  const handleCopyPoster = async (targetRatio: PosterRatio) => {
    trackGameEvent("share_click", { channel: "copy_png", context: props.bundle.filenameBase })
    const canvas = buildCanvas(targetRatio)
    if (!canvas) return
    const result = await copyCanvasImage(canvas, filenameFor(targetRatio))
    showToast(result === "copied" ? `${targetRatio} PNG copied!` : `${targetRatio} PNG saved!`)
  }

  const handleCopyText = async (text: string, label: string) => {
    trackGameEvent("share_click", { channel: "copy_text", context: props.bundle.filenameBase })
    const ok = await copyTextSafe(text)
    if (ok) showToast(label)
  }

  const handleQuickCopy = async () => {
    if (props.onQuickCopy) {
      const outcome = await props.onQuickCopy()
      if (typeof outcome === "string" && outcome) {
        showToast(outcome)
      } else if (outcome === true) {
        showToast("Copied!")
      }
      return
    }
    await handleCopyText(props.bundle.copyText, "Scorecard copied!")
  }

  return (
    <div className={`w-full ${props.compact ? "max-w-full" : "max-w-xl"}`}>
      {/* Primary Action Row */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {props.primaryAction}
        {props.quickCopyLabel && (
          <button
            type="button"
            onClick={() => void handleQuickCopy()}
            className={`inline-flex items-center justify-center gap-1.5 rounded-none border font-bold tracking-[0.1em] uppercase transition ${
              props.compact
                ? "min-h-9 flex-1 border-[#FF6B6B]/60 bg-[#FF6B6B]/15 px-3 py-1.5 text-[10.5px] text-[#FF6B6B] hover:bg-[#FF6B6B] hover:text-[#12141A]"
                : "min-h-11 border-white/25 bg-[#1B1E26] px-5 py-2.5 text-xs text-[#F4F5F6] hover:border-[#FF6B6B] hover:text-white"
            }`}
          >
            <span>{props.quickCopyLabel}</span>
          </button>
        )}
        <button
          type="button"
          aria-expanded={shareOpen}
          onClick={() => {
            setShareOpen((open) => {
              const next = !open
              if (next) props.onShareOpen?.()
              return next
            })
          }}
          className={`inline-flex items-center justify-center gap-1.5 rounded-none border font-bold tracking-[0.1em] uppercase transition ${
            props.compact
              ? props.quickCopyLabel
                ? "min-h-9 shrink-0 px-3 py-1.5 text-[10.5px]"
                : "min-h-8 px-3 py-1 text-[10.5px]"
              : props.quickCopyLabel
                ? "min-h-9 px-3.5 py-1.5 text-[10.5px]"
                : "min-h-11 px-5 py-2.5 text-xs"
          } ${
            shareOpen
              ? "border-[#FF6B6B] bg-[#FF6B6B]/15 text-[#FF6B6B]"
              : "border-white/25 bg-[#1B1E26] text-[#F4F5F6] hover:border-[#FF6B6B] hover:text-white"
          }`}
        >
          <span>{shareOpen ? "Hide Share" : (props.shareLabel ?? "More Share")}</span>
          {!shareOpen && <span aria-hidden="true">↗</span>}
        </button>
      </div>

      {props.secondaryAction && (
        <div className="mt-2 flex justify-center">{props.secondaryAction}</div>
      )}

      {/* Collapsible Share Tray */}
      {shareOpen && (
        <div className="mt-3 space-y-2.5 rounded-none border border-white/15 bg-[#12141A]/85 p-3">
          {props.shareStatusHint && (
            <p className="text-center font-mono text-[10px] text-[#F4F5F6]/55">
              {props.shareStatusHint}
            </p>
          )}
          {props.extraShareContent}

          {(hasPoster || (!props.compact && !props.quickCopyLabel)) && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {!props.compact && !props.quickCopyLabel && (
                <button
                  type="button"
                  onClick={() => void handleCopyText(props.bundle.copyText, "Scorecard copied!")}
                  className="min-h-9 rounded-none border border-white/20 bg-[#1B1E26] px-3 py-1.5 text-[10.5px] font-bold tracking-[0.08em] text-[#F4F5F6] uppercase transition hover:border-[#FF6B6B]"
                >
                  {props.copyLabel ?? "Copy Result"}
                </button>
              )}
              {hasPoster && (
                <button
                  type="button"
                  onClick={() => openPreview(hasVertical ? "9:16" : "16:9")}
                  className="min-h-9 rounded-none border border-white/20 bg-[#1B1E26] px-3 py-1.5 text-[10.5px] font-bold tracking-[0.08em] text-[#F4F5F6] uppercase transition hover:border-[#FF6B6B]"
                >
                  Score Poster
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <a
              href={intentUrls.x}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackGameEvent("share_click", { channel: "x", context: props.bundle.filenameBase })
              }
              className="inline-flex min-h-9 items-center gap-1.5 rounded-none border border-white/25 bg-[#12141A] px-3 py-1.5 text-[10.5px] font-bold tracking-[0.1em] text-[#F4F5F6] uppercase transition hover:border-[#F4F5F6] hover:bg-[#F4F5F6] hover:text-[#12141A]"
            >
              <span aria-hidden="true">𝕏</span>
              <span>Post</span>
            </a>
            <a
              href={intentUrls.reddit}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackGameEvent("share_click", {
                  channel: "reddit",
                  context: props.bundle.filenameBase,
                })
              }
              className="inline-flex min-h-9 items-center gap-1.5 rounded-none border border-orange-400/50 bg-orange-500/15 px-3 py-1.5 text-[10.5px] font-bold tracking-[0.1em] text-orange-200 uppercase transition hover:border-orange-300 hover:bg-orange-500/30"
            >
              <span>Reddit</span>
            </a>
            <a
              href={intentUrls.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackGameEvent("share_click", {
                  channel: "whatsapp",
                  context: props.bundle.filenameBase,
                })
              }
              className="inline-flex min-h-9 items-center gap-1.5 rounded-none border border-emerald-400/50 bg-emerald-500/15 px-3 py-1.5 text-[10.5px] font-bold tracking-[0.1em] text-emerald-200 uppercase transition hover:border-emerald-300 hover:bg-emerald-500/30"
            >
              <span>WhatsApp</span>
            </a>
            {hasVertical && (
              <button
                type="button"
                onClick={() => void handleTikTokAction()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-none bg-[#FF6B6B] px-3.5 py-1.5 text-[10.5px] font-black tracking-[0.1em] text-[#12141A] uppercase transition hover:bg-[#F4F5F6]"
              >
                <span>TikTok 9:16</span>
              </button>
            )}
          </div>
        </div>
      )}

      {toast && (
        <p
          role="status"
          aria-live="polite"
          className="mt-1.5 text-center font-mono text-[10.5px] font-bold text-[#FF6B6B]"
        >
          {toast}
        </p>
      )}

      {/* Viewport-Fixed Live Poster Preview Modal */}
      {previewOpen && previewSrc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Share poster preview"
          onClick={(event) => {
            if (event.target === event.currentTarget) setPreviewOpen(false)
          }}
          className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-[#12141A]/92 p-4 pt-6 backdrop-blur-sm sm:items-center sm:pt-4"
        >
          <div className="my-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-none border border-white/20 bg-[#1B1E26] p-4 text-[#F4F5F6] shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-2">
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] text-[#FF6B6B] uppercase">
                  Poster Studio · {previewRatio === "9:16" ? "1080×1920 Vertical" : "1200×675 Landscape"}
                </p>
                <h3 className="text-sm font-bold text-white">{props.bundle.headline}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="min-h-8 rounded-none border border-white/20 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-[#FF6B6B] hover:text-white"
              >
                Close
              </button>
            </div>

            {hasVertical && hasLandscape && (
              <div className="flex justify-center gap-1.5">
                {(["9:16", "16:9"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => openPreview(opt)}
                    className={`min-h-8 px-3 py-1 font-mono text-[11px] font-bold transition ${
                      previewRatio === opt
                        ? "bg-[#FF6B6B] text-[#12141A]"
                        : "border border-white/15 bg-[#12141A] text-[#F4F5F6]/75 hover:border-[#FF6B6B]"
                    }`}
                  >
                    {opt === "9:16" ? "9:16 TikTok / Reels" : "16:9 X / Reddit"}
                  </button>
                ))}
              </div>
            )}

            <div className="flex justify-center bg-[#12141A] p-2">
              <img
                src={previewSrc}
                alt={`${props.bundle.headline} share poster`}
                className={
                  previewRatio === "9:16"
                    ? "max-h-[56dvh] w-auto border border-white/15"
                    : "h-auto w-full border border-white/15"
                }
              />
            </div>

            <div className="flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => handleDownload(previewRatio)}
                className="min-h-9 rounded-none bg-[#FF6B6B] px-4 py-1.5 text-xs font-black tracking-[0.08em] text-[#12141A] uppercase hover:bg-[#F4F5F6]"
              >
                Download PNG
              </button>
              <button
                type="button"
                onClick={() => void handleCopyPoster(previewRatio)}
                className="min-h-9 rounded-none border border-white/25 bg-[#12141A] px-3.5 py-1.5 text-xs font-bold tracking-[0.08em] text-[#F4F5F6] uppercase hover:border-[#FF6B6B]"
              >
                Copy Image
              </button>
              <button
                type="button"
                onClick={() =>
                  void handleCopyText(
                    previewRatio === "9:16" ? props.bundle.tiktokCaption : props.bundle.xText,
                    previewRatio === "9:16" ? "TikTok caption copied!" : "Post caption copied!",
                  )
                }
                className="min-h-9 rounded-none border border-white/15 px-3 py-1.5 text-xs font-semibold tracking-[0.08em] text-[#F4F5F6]/85 uppercase hover:border-white/40"
              >
                Copy Caption
              </button>
            </div>
            <p className="text-center text-[10px] text-[#F4F5F6]/50">
              Mobile tip: tap &amp; hold the image above to save directly to Photos.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
