import { getTranslations } from "next-intl/server"
import { getSupportedLocale } from "@/config/SiteConfig"
import type { GamePageData } from "@/libs/GamePageSchema"

function TextList(props: { items: string[] }) {
  if (!props.items.length) return null
  return (
    <ul className="mt-3 list-disc space-y-1.5 pl-5 text-slate-200">
      {props.items.map((item, index) => <li key={index}>{item}</li>)}
    </ul>
  )
}

function DetailCard(props: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-700 bg-slate-900/70 p-5">
      <h3 className="text-lg font-semibold text-white">{props.title}</h3>
      <div className="mt-3 text-sm leading-7 text-slate-200">{props.children}</div>
    </section>
  )
}

/** Static, server-rendered structured game reference within the original MDX URL. */
export async function GamePageDetails(props: { data: GamePageData; locale: string }) {
  const data = props.data
  const t = await getTranslations({
    locale: getSupportedLocale(props.locale),
    namespace: "GameData",
  })

  return (
    <section className="mt-12 border-t border-slate-700 pt-9" aria-label={t("structured_details")}>
      <h2 className="text-2xl font-bold text-white">{t("structured_details")}</h2>
      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm text-slate-300">
        <div><dt className="inline font-semibold text-slate-100">{t("game_version")}: </dt>
          <dd className="inline">{data.gameVersion}</dd></div>
        <div><dt className="inline font-semibold text-slate-100">{t("last_verified")}: </dt>
          <dd className="inline"><time dateTime={data.lastVerified}>{data.lastVerified}</time></dd></div>
      </dl>

      {data.kind === "boss" && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <DetailCard title={data.boss.name}>
            <dl><dt className="font-semibold text-slate-100">{t("location")}</dt>
              <dd>{data.boss.location}</dd></dl>
            {data.boss.weaknesses.length > 0 && (
              <div className="mt-4"><h4 className="font-semibold">{t("weaknesses")}</h4>
                <TextList items={data.boss.weaknesses} /></div>
            )}
            {data.boss.rewards.length > 0 && (
              <div className="mt-4"><h4 className="font-semibold">{t("rewards")}</h4>
                <TextList items={data.boss.rewards} /></div>
            )}
          </DetailCard>
          <DetailCard title={t("phases")}>
            <ol className="space-y-4">
              {data.boss.phases.map((phase, index) => (
                <li key={index}>
                  <strong className="text-white">{phase.name}</strong>
                  <p className="mt-1">{phase.description}</p>
                </li>
              ))}
            </ol>
          </DetailCard>
        </div>
      )}

      {data.kind === "weapon" && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <DetailCard title={data.weapon.name}>
            <dl className="space-y-2">
              <div><dt className="inline font-semibold">{t("category")}: </dt>
                <dd className="inline">{data.weapon.category}</dd></div>
              {data.weapon.rarity && <div><dt className="inline font-semibold">{t("rarity")}: </dt>
                <dd className="inline">{data.weapon.rarity}</dd></div>}
              {data.weapon.stats.map((stat, index) => (
                <div key={index}><dt className="inline font-semibold">{stat.label}: </dt>
                  <dd className="inline">{stat.value}</dd></div>
              ))}
            </dl>
          </DetailCard>
          <div className="grid gap-4">
            <DetailCard title={t("acquisition")}><TextList items={data.weapon.acquisition} /></DetailCard>
            {data.weapon.upgrades?.length ? (
              <DetailCard title={t("upgrades")}><TextList items={data.weapon.upgrades} /></DetailCard>
            ) : null}
          </div>
        </div>
      )}

      {data.kind === "character" && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <DetailCard title={data.character.name}>
            <p><strong>{t("role")}:</strong> {data.character.role}</p>
            <h4 className="mt-4 font-semibold">{t("unlock_methods")}</h4>
            <TextList items={data.character.unlockMethods} />
          </DetailCard>
          {data.character.abilities.length > 0 && (
            <DetailCard title={t("abilities")}>
              <ul className="space-y-4">
                {data.character.abilities.map((ability, index) => (
                  <li key={index}><strong className="text-white">{ability.name}</strong>
                    <p className="mt-1">{ability.description}</p></li>
                ))}
              </ul>
            </DetailCard>
          )}
        </div>
      )}

      {data.kind === "codes" && (
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-700">
          <table className="min-w-full divide-y divide-slate-700 text-left text-sm">
            <thead className="bg-slate-800 text-slate-100">
              <tr>
                <th scope="col" className="px-4 py-3">{t("code")}</th>
                <th scope="col" className="px-4 py-3">{t("reward")}</th>
                <th scope="col" className="px-4 py-3">{t("status")}</th>
                <th scope="col" className="px-4 py-3">{t("last_checked")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700 bg-slate-900/70">
              {data.codes.map((item, index) => (
                <tr key={index}>
                  <td className="px-4 py-3 font-mono font-semibold break-all">{item.code}</td>
                  <td className="px-4 py-3">{item.reward}</td>
                  <td className="px-4 py-3">{t(item.status)}</td>
                  <td className="px-4 py-3"><time dateTime={item.lastChecked}>{item.lastChecked}</time></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data.kind === "tier-list" && (
        <div className="mt-6">
          <p className="text-slate-200"><strong>{t("criteria")}:</strong> {data.criteria}</p>
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-700">
            <table className="min-w-full divide-y divide-slate-700 text-left text-sm">
              <thead className="bg-slate-800 text-slate-100">
                <tr>
                  <th scope="col" className="px-4 py-3">{t("tier")}</th>
                  <th scope="col" className="px-4 py-3">{t("name")}</th>
                  <th scope="col" className="px-4 py-3">{t("reason")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700 bg-slate-900/70">
                {data.entries.map((item, index) => (
                  <tr key={index}>
                    <td className="px-4 py-3 font-bold text-brand">{item.tier}</td>
                    <td className="px-4 py-3 font-semibold">{item.name}</td>
                    <td className="px-4 py-3">{item.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="mt-7 border-t border-slate-700 pt-5">
        <h3 className="font-semibold text-white">{t("sources")}</h3>
        <ul className="mt-2 list-disc space-y-2 pl-5 text-sm">
          {data.sources.map((source, index) => (
            <li key={index}>
              <a className="text-brand-text underline underline-offset-2 hover:text-brand-hover"
                href={source.url} target="_blank" rel="noopener noreferrer">
                {source.title}
              </a>
              {source.datePublished ? <span className="ml-2 text-slate-400">({source.datePublished})</span> : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
