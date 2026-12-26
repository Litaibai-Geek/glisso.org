import * as z from "zod"
import { supportedLocaleCodes } from "@/config/SiteConfig"

const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u)
const internalPathSchema = z.string().regex(/^\/(?:[a-z0-9-]+\/)*$/u)
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/u)
const httpUrlSchema = z.url().refine((url) => /^https?:\/\//u.test(url), {
  message: "Expected an HTTP(S) URL.",
})
const imageSourceSchema = z.union([
  httpUrlSchema,
  z.string().regex(/^\/(?:[^\s]+)$/u),
])

const ctaSchema = z
  .object({
    label: z.string().trim().min(1),
    href: internalPathSchema,
  })
  .strict()

const videoSchema = z
  .object({
    provider: z.string().trim().min(1),
    videoId: z.string().trim().min(1),
    title: z.string().trim().min(1),
    description: z.string().trim().min(1).optional(),
    seoTitle: z.string().trim().min(1).optional(),
    seoDescription: z.string().trim().min(1).optional(),
    sourceUrl: httpUrlSchema.optional(),
    sourceVerified: z.boolean(),
    thumbnailUrl: imageSourceSchema.optional(),
  })
  .strict()

/** Validates generated content plans before a page uses them. */
export const SitePlanSchema = z
  .object({
    site: z
      .object({
        name: z.string().trim().min(1),
        locale: z.enum(supportedLocaleCodes),
        topic: z.string().trim().min(1),
        description: z.string().trim().min(1).optional(),
        siteUrl: httpUrlSchema.optional(),
        contactEmail: z.email().optional(),
        generatedAt: z.iso.datetime(),
        seoTitle: z.string().trim().min(1).optional(),
        seoDescription: z.string().trim().min(1).optional(),
      })
      .strict(),
    navigation: z.array(
      z
        .object({
          label: z.string().trim().min(1),
          href: internalPathSchema,
          pinned: z.boolean(),
        })
        .strict(),
    ),
    sections: z.array(
      z
        .object({
          slug: slugSchema,
          translationKey: slugSchema,
          label: z.string().trim().min(1),
          purpose: z.string().trim().min(1),
          status: z.enum([
            "planned",
            "draft",
            "review",
            "published",
            "archived",
          ]),
          seoTitle: z.string().trim().min(1).optional(),
          seoDescription: z.string().trim().min(1).optional(),
        })
        .strict(),
    ),
    homepage: z
      .object({
        modules: z.array(
          z
            .object({
              type: z.enum([
                "hero",
                "game-stage",
                "related-games",
                "quick-links",
                "featured",
                "latest",
                "faq",
                "video",
                "video-playlist",
                "game-overview",
                "game-hubs",
                "search",
              ]),
              title: z.string().trim().min(1).optional(),
              kicker: z.string().trim().min(1).optional(),
              description: z.string().trim().min(1).optional(),
              primaryCta: ctaSchema.optional(),
              secondaryCta: ctaSchema.optional(),
              stageMode: z.enum(["iframe", "component"]).optional(),
              iframeUrl: httpUrlSchema.optional(),
              componentKey: z.string().trim().min(1).optional(),
              aspectRatio: z.enum(["16/9", "4/3", "16/10"]).optional(),
              controls: z
                .array(
                  z
                    .object({
                      key: z.string().trim().min(1),
                      action: z.string().trim().min(1),
                    })
                    .strict(),
                )
                .optional(),
              tips: z.array(z.string().trim().min(1)).optional(),
              disclaimer: z.string().trim().min(1).optional(),
              gameCards: z
                .array(
                  z
                    .object({
                      title: z.string().trim().min(1),
                      description: z.string().trim().min(1),
                      href: z.union([internalPathSchema, httpUrlSchema]),
                      badge: z.string().trim().min(1).optional(),
                      thumbnailUrl: imageSourceSchema.optional(),
                    })
                    .strict(),
                )
                .optional(),
              items: z
                .array(
                  z
                    .object({
                      label: z.string().trim().min(1),
                      description: z.string().trim().min(1),
                      href: internalPathSchema,
                    })
                    .strict(),
                )
                .optional(),
              faqItems: z
                .array(
                  z
                    .object({
                      question: z.string().trim().min(1),
                      answer: z.string().trim().min(1),
                      href: internalPathSchema.optional(),
                      linkLabel: z.string().trim().min(1).optional(),
                    })
                    .strict(),
                )
                .optional(),
              slugs: z.array(slugSchema).optional(),
              section: slugSchema.optional(),
              limit: z.number().int().positive().optional(),
              provider: z.string().trim().min(1).optional(),
              videoId: z.string().trim().min(1).optional(),
              watchUrl: httpUrlSchema.optional(),
              sourceUrl: httpUrlSchema.optional(),
              sourceLabel: z.string().trim().min(1).optional(),
              sourceVerified: z.boolean().optional(),
              reviewRequired: z.boolean().optional(),
              placement: z.enum(["hero", "section"]).optional(),
              videos: z.array(videoSchema).optional(),
            })
            .strict(),
        ),
      })
      .strict(),
  })
  .strict()

/** Validates article inventory records before a page resolves an article. */
export const ManifestEntrySchema = z
  .object({
    slug: slugSchema,
    translationKey: slugSchema,
    title: z.string().trim().min(1),
    section: slugSchema,
    url: internalPathSchema,
    primaryKeyword: z.string().trim().min(1),
    secondaryKeywords: z.array(z.string().trim().min(1)),
    playerQuestion: z.string().trim().min(1),
    intent: z.string().trim().min(1),
    pageType: z.string().trim().min(1),
    contentRole: z.string().trim().min(1),
    parentSlug: slugSchema.nullable(),
    priority: z.string().trim().min(1),
    status: z.enum(["planned", "draft", "review", "published", "archived"]),
    evidenceSourceIds: z.array(z.number().int().nonnegative()),
    relatedSlugs: z.array(slugSchema),
    pinned: z.boolean(),
  })
  .strict()

/** Validates the generated article inventory. */
export const ContentManifestSchema = z.array(ManifestEntrySchema)

const articleSourceSchema = z
  .object({
    title: z.string().trim().min(1),
    url: httpUrlSchema,
    datePublished: dateSchema.optional(),
  })
  .strict()

const articleVideoSchema = z
  .object({
    provider: z.string().trim().min(1).optional(),
    videoId: z.string().trim().min(1).optional(),
    title: z.string().trim().min(1).optional(),
    description: z.string().trim().min(1).optional(),
    verified: z.boolean().optional(),
    sourceId: z.number().int().nonnegative().optional(),
    sourceUrl: httpUrlSchema.optional(),
  })
  .strict()

/** Validates MDX frontmatter before an article is rendered. */
export const ArticleFrontmatterSchema = z
  .object({
    title: z.string().trim().min(1).optional(),
    description: z.string().trim().min(1).optional(),
    seoTitle: z.string().trim().min(1).optional(),
    seoDescription: z.string().trim().min(1).optional(),
    author: z.string().trim().min(1).optional(),
    image: z
      .union([
        imageSourceSchema,
        z
          .object({
            src: imageSourceSchema.optional(),
            alt: z.string().trim().min(1).optional(),
            credit: z.string().trim().min(1).optional(),
            sourceId: z.number().int().nonnegative().optional(),
            sourceUrl: httpUrlSchema.optional(),
          })
          .strict(),
      ])
      .optional(),
    datePublished: dateSchema.optional(),
    dateModified: dateSchema.optional(),
    lastVerified: dateSchema.optional(),
    tags: z.array(z.string().trim().min(1)).optional(),
    sources: z.array(articleSourceSchema).optional(),
    videos: z.array(articleVideoSchema).optional(),
  })
  // Generated articles retain pipeline traceability metadata in addition to
  // the renderer fields validated above.
  .passthrough()

export type ArticleFrontmatter = z.infer<typeof ArticleFrontmatterSchema>
export type ManifestEntry = z.infer<typeof ManifestEntrySchema>
export type SitePlan = z.infer<typeof SitePlanSchema>
export type SiteSection = SitePlan["sections"][number]
