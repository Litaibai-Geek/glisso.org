import { Env } from "@/libs/Env"

/**
 * Serves the configured IndexNow key at a stable verification URL.
 * @returns The verification key response, or a not-found response when disabled.
 */
export function GET() {
  if (!Env.INDEXNOW_KEY) {
    return new Response(null, { status: 404 })
  }

  return new Response(Env.INDEXNOW_KEY, {
    headers: {
      "Cache-Control": "public, max-age=86400",
      "Content-Type": "text/plain; charset=utf-8",
    },
  })
}
