"use client"

import { useEffect, useMemo, useState } from "react"
import { useTranslations } from "next-intl"
import type { SupportedLocaleCode } from "@/config/SiteConfig"

type SearchEntry = {
  title: string
  description: string
  section: string
  pageType: string
  url: string
  keywords: string[]
}

type SearchIndex = { version: number; locale: string; entries: SearchEntry[] }

const indexCache = new Map<string, SearchEntry[]>()

function normalize(value: string) {
  return value.toLocaleLowerCase().normalize("NFKC").trim()
}

export function StaticGameSearch(props: {
  locale: SupportedLocaleCode
  variant?: "compact" | "full"
  inputId?: string
}) {
  const t = useTranslations("GameSearch")
  const [query,setQuery] = useState("")
  const [section,setSection] = useState("")
  const [entries,setEntries] = useState<SearchEntry[]>([])
  const [status,setStatus] = useState<"idle"|"loading"|"ready"|"error">("idle")
  const [open,setOpen] = useState(false)
  const compact = props.variant==="compact"
  const inputId = props.inputId ?? (compact?"game-search-header":"game-search-home")

  useEffect(()=>{
    setQuery("")
    setSection("")
    setOpen(false)
    const cached = indexCache.get(props.locale)
    setEntries(cached??[])
    setStatus(cached?"ready":"idle")
  },[props.locale])

  useEffect(()=>{
    if(!open)return
    const cached=indexCache.get(props.locale)
    if(cached){setEntries(cached);setStatus("ready");return}
    const abort = new AbortController()
    setStatus("loading")
    fetch("/search-index/"+props.locale+".json",{signal:abort.signal})
      .then(async response=>{
        if(!response.ok)throw new Error("Search index not available")
        return response.json() as Promise<SearchIndex>
      })
      .then(data=>{
        if(data.version!==1 || data.locale!==props.locale || !Array.isArray(data.entries)){
          throw new Error("Unexpected search index format")
        }
        indexCache.set(props.locale,data.entries)
        setEntries(data.entries)
        setStatus("ready")
      })
      .catch((error:unknown)=>{
        if(error instanceof Error && error.name==="AbortError")return
        setStatus("error")
      })
    return ()=>abort.abort()
  },[open,props.locale])

  const categories=useMemo(()=>[...new Set(entries.map(item=>item.section))]
    .sort((a,b)=>a.localeCompare(b)),[entries])

  const results=useMemo(()=>{
    const words=normalize(query).split(/\s+/u).filter(Boolean)
    if(!words.length && !section)return []
    return entries.filter(entry=>!section || entry.section===section).map(entry=>{
      const title=normalize(entry.title)
      const haystack=normalize([
        entry.title,entry.description,entry.section,entry.pageType,...entry.keywords,
      ].join(" "))
      const score=words.every(word=>haystack.includes(word))
        ? (words.length?words.reduce((n,word)=>n+(title.includes(word)?5:1),0):1) : 0
      return {entry,score}
    }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score)
      .slice(0,12).map(x=>x.entry)
  },[query,entries,section])

  return (
    <div className={compact?"relative w-full min-w-0 sm:w-56":"mx-auto max-w-3xl"}>
      <label htmlFor={inputId}
        className={compact?"sr-only":"mb-3 block text-sm font-bold tracking-[0.14em] text-[#12141A] uppercase"}>
        {t("title")}
      </label>
      <input
        id={inputId}
        type="search"
        value={query}
        onFocus={()=>setOpen(true)}
        onChange={event=>{setQuery(event.target.value);setOpen(true)}}
        onKeyDown={event=>{if(event.key==="Escape")setOpen(false)}}
        placeholder={t("placeholder")}
        autoComplete="off"
        className="w-full rounded-none border border-[#12141A]/20 bg-white/80 px-3 py-1.5 text-xs text-[#12141A] placeholder:text-[#12141A]/45 focus:border-[#12141A] focus:outline-none"
      />
      {!compact&&(
        <div className="mt-3 flex items-center gap-3">
          <label htmlFor="game-search-section" className="text-xs font-medium tracking-wider text-[#12141A]/70 uppercase">
            {t("category")}
          </label>
          <select id="game-search-section" value={section}
            onChange={event=>{setSection(event.target.value);setOpen(true)}}
            className="min-w-0 flex-1 rounded-none border border-[#12141A]/20 bg-white px-3 py-2 text-xs text-[#12141A]">
            <option value="">{t("all_categories")}</option>
            {categories.map(value=><option key={value} value={value}>{value}</option>)}
          </select>
        </div>
      )}
      {open&&(query.trim()||section)&&(
        <div role="region" aria-label={t("results")}
          className={compact
            ?"absolute top-full right-0 z-[60] mt-2 w-[min(90vw,28rem)] rounded-none border border-[#12141A]/25 bg-[#F4F5F6] p-2 shadow-2xl"
            :"mt-3 rounded-none border border-[#12141A]/20 bg-[#F4F5F6] p-2"}>
          {status==="loading" && <p className="p-2 text-xs text-[#12141A]/65" role="status">{t("loading")}</p>}
          {status==="error" && <p className="p-2 text-xs text-[#E5484D]" role="status">{t("error")}</p>}
          {status==="ready"&&results.length===0&&<p className="p-2 text-xs text-[#12141A]/65" role="status">{t("empty")}</p>}
          {status==="ready"&&results.length>0&&(
            <ul className="max-h-96 space-y-px overflow-y-auto bg-[#12141A]/10">
              {results.map(entry=>(
                <li key={entry.url}>
                  <a href={entry.url} onClick={()=>setOpen(false)}
                    className="group block bg-[#F4F5F6] px-3 py-2.5 transition hover:bg-[#12141A] hover:text-[#F4F5F6] focus-visible:outline focus-visible:ring-2 focus-visible:ring-[#FF6B6B]">
                    <span className="block text-xs font-bold text-[#12141A] group-hover:text-[#F4F5F6]">{entry.title}</span>
                    <span className="mt-0.5 block text-[11px] text-[#12141A]/60 group-hover:text-[#F4F5F6]/70">{entry.section} · {entry.description}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
