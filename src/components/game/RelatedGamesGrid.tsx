import { Link } from "@/libs/I18nNavigation"

type GameCard = {
  title: string
  description: string
  href: string
  badge?: string
  thumbnailUrl?: string
}

export function RelatedGamesGrid(props: { title: string; cards: GameCard[] }) {
  if (!props.cards.length) return null

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <h2 className="text-3xl font-bold text-white">{props.title}</h2>
      <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {props.cards.map((card) => {
          const isExternal = /^https?:\/\//u.test(card.href)
          const content = (
            <>
              {card.thumbnailUrl && (
                <div className="mb-4 aspect-video overflow-hidden rounded-lg border border-slate-700 bg-slate-900">
                  <img
                    src={card.thumbnailUrl}
                    alt={card.title}
                    className="h-full w-full object-cover transition group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
              )}
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-white group-hover:text-brand-text">
                  {card.title}
                </h3>
                {card.badge && (
                  <span className="shrink-0 rounded bg-brand/20 px-2 py-0.5 text-xs font-semibold text-brand-text">
                    {card.badge}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-slate-300">{card.description}</p>
            </>
          )

          if (isExternal) {
            return (
              <a
                key={`${card.href}-${card.title}`}
                href={card.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-xl border border-slate-700 bg-slate-800/60 p-5 transition hover:border-brand"
              >
                {content}
              </a>
            )
          }

          return (
            <Link
              key={`${card.href}-${card.title}`}
              href={card.href}
              className="group rounded-xl border border-slate-700 bg-slate-800/60 p-5 transition hover:border-brand"
            >
              {content}
            </Link>
          )
        })}
      </div>
    </section>
  )
}
