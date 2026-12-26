import type { Metadata } from "next"
import Link from "next/link"
import { SiteConfig } from "@/config/SiteConfig"
import "@/styles/global.css"

export const metadata: Metadata = {
  title: `404 — Page Not Found | ${SiteConfig.site.name}`,
  robots: { index: false, follow: false },
}

export default function NotFoundPage() {
  const currentYear = new Date().getFullYear()

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F5F6] font-mono text-[#12141A] antialiased">
      <header className="sticky top-0 z-50 border-b border-[#12141A]/15 bg-[#F4F5F6]/92 backdrop-blur-md">
        <nav className="mx-auto flex h-[60px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="nw-display flex shrink-0 items-center gap-2.5 text-[15px] font-bold tracking-[0.22em] text-[#12141A]"
          >
            <span
              aria-hidden="true"
              className="relative inline-flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#12141A]"
            >
              <span className="h-[2px] w-2.5 bg-[#12141A]" />
            </span>
            {SiteConfig.site.name}
          </Link>
          <div className="flex items-center gap-4 text-[10.5px] font-medium tracking-[0.16em] text-[#12141A]/65 uppercase">
            <Link href="/how-to-play/" className="transition hover:text-[#12141A]">
              How to Play
            </Link>
            <Link href="/tips/" className="transition hover:text-[#12141A]">
              Tips &amp; Strategy
            </Link>
          </div>
        </nav>
      </header>

      <main className="brand-hero-glow flex flex-1 items-center justify-center px-4 py-16 sm:px-6 lg:px-8">
        <div className="w-full max-w-xl border border-[#12141A] bg-[#12141A] p-8 text-center text-[#F4F5F6] shadow-[0_24px_60px_rgba(18,20,26,0.16)] sm:p-10">
          <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#FF6B6B] uppercase">
            // 404 — Off the Beat
          </p>
          <h1 className="nw-display mt-3 text-6xl font-bold leading-none text-[#F4F5F6] sm:text-7xl">
            404
          </h1>
          <p className="mt-4 text-xs leading-6 text-[#F4F5F6]/75 sm:text-sm">
            That page drifted off the measure. Head back to the rhythm stage or browse our sight-reading guides.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="nw-chamfer bg-[#FF6B6B] px-6 py-3 text-xs font-bold tracking-[0.14em] text-[#12141A] uppercase transition hover:bg-[#F4F5F6]"
            >
              Play Glisso →
            </Link>
            <Link
              href="/how-to-play/"
              className="border border-white/25 px-5 py-3 text-xs font-medium tracking-[0.14em] text-[#F4F5F6] uppercase transition hover:border-[#FF6B6B] hover:text-[#FF6B6B]"
            >
              How to Play
            </Link>
          </div>
          <div className="mt-7 flex flex-wrap justify-center gap-x-5 gap-y-2 border-t border-white/15 pt-5 text-[10.5px] tracking-[0.14em] text-[#F4F5F6]/60 uppercase">
            <Link href="/tips/" className="transition hover:text-[#FF6B6B]">
              Tips &amp; Strategy
            </Link>
            <Link href="/about/" className="transition hover:text-[#FF6B6B]">
              About
            </Link>
            <Link href="/contact/" className="transition hover:text-[#FF6B6B]">
              Contact
            </Link>
          </div>
        </div>
      </main>

      <footer className="border-t border-[#12141A]/15 bg-[#F4F5F6] px-4 py-5 text-[10px] tracking-[0.14em] text-[#12141A]/55 uppercase sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
          <span>© {currentYear} {SiteConfig.site.name}. Independent rhythm practice tool.</span>
          <span>GLISSO.ORG · WEB AUDIO RHYTHM STUDIO</span>
        </div>
      </footer>
    </div>
  )
}
