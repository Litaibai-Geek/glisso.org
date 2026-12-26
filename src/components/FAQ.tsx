import { Link } from "@/libs/I18nNavigation"

/**
 * FAQ component styled as a high-contrast dark ink accordion band.
 */
export function FAQ(props: {
  items: Array<{
    question: string
    answer: string
    href?: string
    linkLabel?: string
  }>
}) {
  return (
    <section className="mx-auto max-w-3xl">
      <div className="space-y-px border border-white/15 bg-white/15">
        {props.items.map((item, index) => (
          <details
            key={index}
            className="group bg-[#12141A] transition hover:bg-[#1B1E26]"
          >
            <summary className="flex cursor-pointer items-center justify-between gap-4 p-5 text-sm font-bold text-[#F4F5F6] transition">
              <span>{item.question}</span>
              <svg
                className="h-4 w-4 shrink-0 text-[#FF6B6B] transition group-open:rotate-180"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </summary>
            <div className="border-t border-white/10 px-5 py-4 text-xs leading-6 text-[#F4F5F6]/70">
              <p>{item.answer}</p>
              {item.href && item.linkLabel && (
                <Link
                  href={item.href}
                  className="mt-3 inline-flex text-[11px] font-bold tracking-[0.12em] text-[#FF6B6B] uppercase underline underline-offset-4 transition hover:text-white"
                >
                  {item.linkLabel}
                </Link>
              )}
            </div>
          </details>
        ))}
      </div>
    </section>
  )
}
