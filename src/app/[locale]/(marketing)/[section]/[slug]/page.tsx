import type { Metadata } from "next"
import { MDXRemote } from "next-mdx-remote/rsc"
import { notFound } from "next/navigation"
import { getTranslations, setRequestLocale } from "next-intl/server"
import remarkGfm from "remark-gfm"
import { ContentCard } from "@/components/ContentCard"
import { AdSlot } from "@/components/AdSlot"
import { GamePageDetails } from "@/components/game/GamePageDetails"
import { GlissoRadioPlayer, type RadioStationId } from "@/components/game/glisso/GlissoRadioPlayer"
import { getGamePageData } from "@/libs/GamePageContent"
import { getSupportedLocale, SiteConfig } from "@/config/SiteConfig"
import type { SupportedLocale } from "@/config/SiteConfig"
import {
  absoluteUrl,
  articleDate,
  getArticleSeoAlternates,
  getArticleThumbnail,
  getPublishedArticle,
  getPublishedEntries,
  getRelatedEntries,
  getSection,
} from "@/libs/SiteContent"
import { generateArticleSchema, generateBreadcrumbSchema } from "@/utils/JsonLd"
import { Link } from "@/libs/I18nNavigation"

type ArticlePageProps = {
  params: Promise<{ locale: SupportedLocale; section: string; slug: string }>
}

export const dynamicParams = false

export function generateStaticParams(props: {
  params: { locale: SupportedLocale }
}) {
  return getPublishedEntries(props.params.locale).map((entry) => ({
    section: entry.section,
    slug: entry.slug,
  }))
}

export async function generateMetadata(
  props: ArticlePageProps,
): Promise<Metadata> {
  const { locale, section, slug } = await props.params
  const t = await getTranslations({
    locale: getSupportedLocale(locale),
    namespace: "Site",
  })
  const article = getPublishedArticle(section, slug, locale)
  if (!article) {
    return { title: t("article_not_found") }
  }

  const title =
    article.frontmatter.seoTitle ??
    article.frontmatter.title ??
    article.entry.title
  const description =
    article.frontmatter.seoDescription ??
    article.frontmatter.description ??
    article.entry.playerQuestion
  const thumbnail = getArticleThumbnail(article.entry, locale)
  const image = thumbnail
    ? absoluteUrl(thumbnail.src)
    : SiteConfig.seo.socialImage
      ? absoluteUrl(SiteConfig.seo.socialImage)
      : undefined
  return {
    title,
    description,
    alternates: getArticleSeoAlternates(article.entry, locale),
    openGraph: {
      title,
      description,
      type: "article",
      publishedTime: article.frontmatter.datePublished,
      modifiedTime: articleDate(article),
      images: image ? [{ url: image, alt: thumbnail?.alt }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: image ? [image] : undefined,
    },
  }
}

export default async function ArticlePage(props: ArticlePageProps) {
  const { locale, section, slug } = await props.params
  setRequestLocale(getSupportedLocale(locale))
  const t = await getTranslations("Site")
  const article = getPublishedArticle(section, slug, locale)
  if (!article) {
    notFound()
  }
  if (!article.frontmatter.datePublished) {
    notFound()
  }

  const title = article.frontmatter.title ?? article.entry.title
  const description =
    article.frontmatter.description ?? article.entry.playerQuestion
  const sectionLabel =
    getSection(article.entry.section, locale)?.label ?? article.entry.section
  const thumbnail = getArticleThumbnail(article.entry, locale)
  const articleUrl = absoluteUrl(article.entry.url, locale)
  const structuredData = [
    generateArticleSchema({
      headline: title,
      description,
      url: articleUrl,
      image: thumbnail ? absoluteUrl(thumbnail.src) : undefined,
      datePublished: article.frontmatter.datePublished,
      dateModified: articleDate(article),
      author: article.frontmatter.author,
      publisher: {
        name: SiteConfig.site.name,
        url: absoluteUrl("/", locale),
        logo: SiteConfig.brand.logo
          ? absoluteUrl(SiteConfig.brand.logo)
          : undefined,
      },
    }),
    generateBreadcrumbSchema({
      items: [
        { name: t("home"), item: absoluteUrl("/", locale) },
        {
          name: sectionLabel,
          item: absoluteUrl(`/${article.entry.section}/`, locale),
        },
        { name: title },
      ],
    }),
  ]
  const gameData = getGamePageData(article.entry, locale)
  const related = getRelatedEntries({ entry: article.entry, locale })
  const videos = (article.frontmatter.videos ?? []).filter(
    (video) =>
      video.provider === "youtube" &&
      video.verified === true &&
      /^[A-Za-z0-9_-]{11}$/u.test(video.videoId ?? ""),
  )
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-8 text-[11px] font-medium tracking-[0.12em] text-[#12141A]/55 uppercase">
        <Link href="/" className="hover:text-[#E5484D]">
          {t("home")}
        </Link>
        <span className="px-2">/</span>
        <Link href={`/${article.entry.section}/`} className="hover:text-[#E5484D]">
          {sectionLabel}
        </Link>
      </nav>

      <article>
        <header className="border-b border-[#12141A]/15 pb-8">
          <p className="text-[10.5px] font-bold tracking-[0.22em] text-[#E5484D] uppercase">
            {sectionLabel}
          </p>
          <h1 className="nw-display mt-3 text-3xl font-bold tracking-tight text-[#12141A] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-4 max-w-3xl text-sm leading-7 text-[#12141A]/65">
            {description}
          </p>
          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[11px] tracking-[0.06em] text-[#12141A]/55 uppercase">
            {article.frontmatter.author && (
              <span>{t("by", { author: article.frontmatter.author })}</span>
            )}
            {article.frontmatter.datePublished && (
              <time dateTime={article.frontmatter.datePublished}>
                {t("published", { date: article.frontmatter.datePublished })}
              </time>
            )}
            {article.frontmatter.dateModified &&
              article.frontmatter.dateModified !==
                article.frontmatter.datePublished && (
                <time dateTime={article.frontmatter.dateModified}>
                  {t("updated", { date: article.frontmatter.dateModified })}
                </time>
              )}
            {article.frontmatter.lastVerified && (
              <span>
                {t("last_verified_date", {
                  date: article.frontmatter.lastVerified,
                })}
              </span>
            )}
            <span>{article.readingTime}</span>
          </div>
        </header>

        <GlissoRadioPlayer
          variant="guide"
          initialStation={
            (article.entry.slug === "time-signatures-4-4-3-4-6-8-guide"
              ? "waltz68"
              : article.entry.slug === "rhythm-sight-reading-tips"
                ? "lofi"
                : article.entry.slug === "fix-rushing-and-dragging-tempo-drills"
                  ? "synthwave"
                  : "neosoul") satisfies RadioStationId
          }
          className="mt-6"
        />

        <div className="article-content mt-8">
          <MDXRemote
            source={article.content}
            options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }}
          />
        </div>
        {gameData && <GamePageDetails data={gameData} locale={locale} />}
        {article.frontmatter.sources && article.frontmatter.sources.length > 0 && (
          <section
            className="mt-12 border border-[#12141A]/15 bg-white p-6"
            aria-labelledby="article-sources-heading"
          >
            <h2
              id="article-sources-heading"
              className="nw-display text-sm font-bold tracking-[0.14em] text-[#12141A]"
            >
              {t("sources")}
            </h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-xs text-[#12141A]/75">
              {article.frontmatter.sources.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-[#E5484D] underline underline-offset-4 hover:text-[#12141A]"
                  >
                    {source.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>

      <section className="mt-10 flex flex-col gap-4 border border-[#12141A] bg-[#12141A] p-6 text-[#F4F5F6] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="nw-display text-lg font-bold tracking-[0.06em] text-[#F4F5F6]">
            Practice These Rhythms in Glisso
          </h2>
          <p className="mt-1 text-xs leading-5 text-[#F4F5F6]/70">
            Jump into the 60fps scrolling staff, play 7 classic songs, or test
            your pulse with the 16-beat Blind Tempo Test.
          </p>
        </div>
        <Link
          href="/"
          className="nw-chamfer inline-flex shrink-0 items-center justify-center bg-[#FF6B6B] px-5 py-2.5 text-[11px] font-bold tracking-[0.14em] text-[#12141A] uppercase transition hover:bg-[#F4F5F6]"
        >
          Play Glisso Free →
        </Link>
      </section>

      <AdSlot placement="article-before-related" />

      {videos.length > 0 && (
        <section
          className="mt-14 border-t border-[#12141A]/15 pt-10"
          aria-labelledby="related-video-heading"
        >
          <h2
            id="related-video-heading"
            className="nw-display text-xl font-bold text-[#12141A]"
          >
            {t("related_video")}
          </h2>
          <div className="mt-6 space-y-8">
            {videos.map((video) => (
              <div key={video.videoId}>
                <h3 className="text-base font-bold text-[#12141A]">
                  {video.title ?? t("related_video")}
                </h3>
                {video.description && (
                  <p className="mt-2 max-w-3xl text-xs text-[#12141A]/65">
                    {video.description}
                  </p>
                )}
                <div className="mt-4 aspect-video overflow-hidden border border-[#12141A]/20 bg-[#12141A]">
                  <iframe
                    className="h-full w-full"
                    src={`https://www.youtube-nocookie.com/embed/${video.videoId}`}
                    title={video.title ?? t("related_video")}
                    loading="lazy"
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-14 border-t border-[#12141A]/15 pt-10">
          <h2 className="nw-display text-xl font-bold text-[#12141A]">
            {t("related_guides")}
          </h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {related.map((entry) => (
              <ContentCard
                key={entry.slug}
                entry={entry}
                thumbnail={getArticleThumbnail(entry, locale)}
              />
            ))}
          </div>
        </section>
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
    </div>
  )
}
