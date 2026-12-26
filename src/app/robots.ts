import type { MetadataRoute } from "next"
import { absoluteUrl, isSiteConfigured } from "@/libs/SiteContent"

export const dynamic = "force-static"

export default function robots(): MetadataRoute.Robots {
  const rules = { userAgent: "*", allow: "/" }
  return isSiteConfigured()
    ? { rules, sitemap: absoluteUrl("/sitemap.xml") }
    : { rules }
}
