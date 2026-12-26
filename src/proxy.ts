import createMiddleware from "next-intl/middleware"
import { NextRequest, NextResponse } from "next/server"
import { Env } from "@/libs/Env"
import { routing } from "./libs/I18nRouting"

const intlMiddleware = createMiddleware(routing)

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (Env.INDEXNOW_KEY && pathname === `/${Env.INDEXNOW_KEY}.txt`) {
    return NextResponse.rewrite(new URL("/api/indexnow-key", request.url))
  }

  if (pathname === "/en" || pathname.startsWith("/en/")) {
    const target = request.nextUrl.clone()
    const unprefixedPath =
      pathname === "/en" || pathname === "/en/" ? "/" : pathname.slice(3)
    target.pathname =
      unprefixedPath === "/" || unprefixedPath.endsWith("/")
        ? unprefixedPath
        : `${unprefixedPath}/`
    return NextResponse.redirect(target, 308)
  }
  return intlMiddleware(request)
}

export const config = {
  matcher: [
    "/((?!_next|_vercel|api|.*\\..*).*)",
    "/:indexNowKey([A-Za-z0-9_-]{8,128}\\.txt)",
  ],
}
