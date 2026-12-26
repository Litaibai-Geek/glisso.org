import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

// Explicit opt-in; normal Next/OpenNext production builds are unchanged.
const isStatic = process.env.GAME_MODE_STATIC_EXPORT === "1"

const baseConfig: NextConfig = {
  devIndicators: { position: "bottom-right" },
  poweredByHeader: false,
  reactStrictMode: true,
  reactCompiler: process.env.NODE_ENV === "production",
  trailingSlash: true,
  ...(isStatic ? { output: "export" as const, images: { unoptimized: true } } : {}),
}

export default createNextIntlPlugin("./src/libs/I18n.ts")(baseConfig)
