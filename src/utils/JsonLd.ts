/**
 * Generates JSON-LD structured data for SEO.
 */

type Organization = {
  name: string
  url: string
  logo?: string
  sameAs?: string[]
  disambiguatingDescription?: string
}

type Article = {
  headline: string
  description: string
  url: string
  image?: string
  datePublished: string
  dateModified?: string
  author?: string
  publisher: Organization
}

type BreadcrumbItem = {
  name: string
  item?: string
}

/**
 * Generates Organization JSON-LD schema.
 */
export function generateOrganizationSchema(props: Organization) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: props.name,
    url: props.url,
    logo: props.logo,
    sameAs: props.sameAs,
    disambiguatingDescription: props.disambiguatingDescription,
  }
}

/**
 * Generates Article JSON-LD schema.
 */
export function generateArticleSchema(props: Article) {
  const authorName = props.author ?? `${props.publisher.name} Editorial Team`
  const isOrgAuthor =
    /\b(team|editorial|staff|studio)\b/iu.test(authorName) ||
    authorName.toLowerCase() === props.publisher.name.toLowerCase()

  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: props.headline,
    description: props.description,
    mainEntityOfPage: props.url,
    image: props.image,
    datePublished: props.datePublished,
    dateModified: props.dateModified ?? props.datePublished,
    author: isOrgAuthor
      ? {
          "@type": "Organization",
          name: authorName,
          url: props.publisher.url,
        }
      : {
          "@type": "Person",
          name: authorName,
        },
    publisher: {
      "@type": "Organization",
      name: props.publisher.name,
      url: props.publisher.url,
      logo: props.publisher.logo
        ? {
            "@type": "ImageObject",
            url: props.publisher.logo,
          }
        : undefined,
    },
  }
}

/**
 * Generates BreadcrumbList JSON-LD schema.
 */
export function generateBreadcrumbSchema(props: { items: BreadcrumbItem[] }) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: props.items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.item,
    })),
  }
}

/**
 * Generates WebSite JSON-LD schema.
 */
export function generateWebSiteSchema(props: { name: string; url: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: props.name,
    url: props.url,
  }
}

/**
 * Generates VideoGame JSON-LD schema for playable mini-game pages.
 */
export function generateVideoGameSchema(props: {
  name: string
  alternateName?: string
  description: string
  url: string
  genre?: string
  image?: string
  playMode?: string
  gamePlatform?: string[]
  keywords?: string
  featureList?: string[]
  dateModified?: string
  publisher?: Organization
  disambiguatingDescription?: string
}) {
  return {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: props.name,
    alternateName: props.alternateName,
    description: props.description,
    disambiguatingDescription: props.disambiguatingDescription,
    url: props.url,
    applicationCategory: "Game",
    operatingSystem: "Any (Web Browser)",
    gamePlatform: props.gamePlatform,
    playMode: props.playMode ?? "SinglePlayer",
    genre: props.genre ?? "Casual",
    keywords: props.keywords,
    featureList: props.featureList,
    dateModified: props.dateModified,
    publisher: props.publisher
      ? {
          "@type": "Organization",
          name: props.publisher.name,
          url: props.publisher.url,
          logo: props.publisher.logo
            ? {
                "@type": "ImageObject",
                url: props.publisher.logo,
              }
            : undefined,
        }
      : undefined,
    image: props.image,
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  }
}

/**
 * Generates FAQPage JSON-LD schema for pages with an FAQ module.
 */
export function generateFaqSchema(props: {
  items: Array<{ question: string; answer: string }>
}) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: props.items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  }
}
