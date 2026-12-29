/**
 * Computes the vertical scroll offset that centers the game stage below the sticky header.
 * @param options Current scroll position, stage rect, viewport height, and sticky header height.
 * @returns Non-negative target scrollY offset in pixels.
 */
export function computeCenteredStageScrollTop(options: {
  scrollY: number
  rectTop: number
  rectHeight: number
  viewportHeight: number
  stickyHeaderHeight: number
}): number {
  const usableHeight = Math.max(200, options.viewportHeight - options.stickyHeaderHeight)
  const nodeTop = options.scrollY + options.rectTop
  const rawTop =
    options.rectHeight < usableHeight
      ? nodeTop - options.stickyHeaderHeight - (usableHeight - options.rectHeight) / 2
      : nodeTop - options.stickyHeaderHeight - 8

  return Math.max(0, Math.round(rawTop))
}

/**
 * Centers the game stage inside the visible viewport after React commits the updated layout.
 * @param node Root HTMLElement of the game stage.
 */
export function centerStageInViewport(node: HTMLElement | null): void {
  if (!node || typeof window === "undefined") {
    return
  }

  node.scrollTop = 0

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      const rect = node.getBoundingClientRect()
      if (rect.height === 0) {
        return
      }

      const viewportHeight = window.visualViewport?.height ?? window.innerHeight
      const stickyHeaderHeight = viewportHeight <= 500 ? 0 : 60
      const isMobileViewport = window.innerWidth < 768 || viewportHeight <= 520
      const isClipped = rect.top < stickyHeaderHeight + 4 || rect.bottom > viewportHeight - 4

      if (!isMobileViewport && !isClipped) {
        return
      }

      const targetTop = computeCenteredStageScrollTop({
        scrollY: window.scrollY,
        rectTop: rect.top,
        rectHeight: rect.height,
        viewportHeight,
        stickyHeaderHeight,
      })
      window.scrollTo({ top: targetTop, behavior: "auto" })
    })
  })
}
