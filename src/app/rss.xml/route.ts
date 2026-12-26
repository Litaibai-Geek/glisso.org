import {
  absoluteUrl,
  getArticle,
  getPublishedEntries,
  getSiteDescription,
  getSiteName,
  isSiteConfigured,
} from "@/libs/SiteContent"

// Precompute RSS at build time rather than per Worker request.
export const dynamic = "force-static"

function escapeXml(value: string): string {
  return value.replace(
    /[<>&'"]/gu,
    (character) =>
      ({
        '"': "&quot;",
        "&": "&amp;",
        "'": "&apos;",
        "<": "&lt;",
        ">": "&gt;",
      })[character] ?? character,
  )
}

export function GET() {
  if (!isSiteConfigured()) {
    return new Response(null, { status: 404 })
  }

  const items = getPublishedEntries()
    .slice(0, 30)
    .map((entry) => {
      const article = getArticle(entry)
      const publishedAt = article?.frontmatter.datePublished
      const publishedDate = publishedAt
        ? `<pubDate>${new Date(publishedAt).toUTCString()}</pubDate>`
        : ""
      return `<item><title>${escapeXml(entry.title)}</title><link>${escapeXml(absoluteUrl(entry.url))}</link><guid>${escapeXml(absoluteUrl(entry.url))}</guid><description>${escapeXml(article?.frontmatter.description ?? entry.playerQuestion)}</description>${publishedDate}</item>`
    })
    .join("")
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${escapeXml(getSiteName())}</title><link>${escapeXml(absoluteUrl("/"))}</link><description>${escapeXml(getSiteDescription() ?? getSiteName())}</description>${items}</channel></rss>`
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  })
}
