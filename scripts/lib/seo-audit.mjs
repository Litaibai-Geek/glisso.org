import path from "node:path"

export const fixedRoutes = [
  "/", "/tempo-test/", "/rhythm-trainer/", "/rhythm-ear-training/",
  "/about/", "/contact/", "/privacy/", "/terms/", "/editorial-policy/",
]
const staticFile = /\.(?:avif|gif|ico|jpe?g|png|svg|webp|woff2?|pdf|mp4|webm|txt|xml)$/iu
const routePattern = /^\/(?:[a-z0-9-]+\/)*$/u
const placeholderHosts = new Set(["example.com", "example.net", "example.org", "example.test"])
const warningText = /\[REVIEW REQUIRED\]|REPLACE:|Placeholder source|Template editor/iu

export function sitePath(url, locale, defaultLocale="en") {
  if (!routePattern.test(url)) throw new Error("Invalid route path: " + url)
  return locale === defaultLocale ? url : "/" + locale + url
}

export function inventory(config, locales) {
  const output = []
  const indexed = []
  const indexedLocaleSet = new Set(config.i18n.indexedLocales)
  for (const {locale,plan,manifest} of locales) {
    const sections = plan.sections.filter(item => item.status === "published")
    const allowed = new Set(sections.map(s=>s.slug))
    const pages = [
      ...fixedRoutes.map(url=>({url, kind:"fixed", translationKey:url})),
      ...sections.map(s=>({url:"/"+s.slug+"/",kind:"section",translationKey:s.translationKey})),
      ...manifest.filter(a=>a.status==="published" && allowed.has(a.section))
        .map(a=>({url:a.url,kind:"article",translationKey:a.translationKey,entry:a})),
    ]
    for(const page of pages) {
      const route={...page,locale,path:sitePath(page.url,locale,config.i18n.defaultLocale)}
      output.push(route)
      if(config.publishing.enabled && indexedLocaleSet.has(locale)) indexed.push(route)
    }
  }
  return {output,indexed}
}

function normalizePath(href,base,siteUrl) {
  if(!href || href.startsWith("#") || /^(?:mailto:|tel:|javascript:|data:)/iu.test(href)) return null
  if(href.startsWith("//")) return null
  let url
  try {
    url=new URL(href, "https://audit.invalid"+base)
  } catch { return {invalid:href} }
  const hostname=url.hostname.toLowerCase()
  let own=hostname==="audit.invalid"
  if(!own && siteUrl) {
    try {own=hostname===new URL(siteUrl).hostname.toLowerCase()} catch {}
  }
  if(!own) return null
  const pathname=decodeURI(url.pathname)
  if(staticFile.test(pathname))return {asset:pathname}
  const normalized=pathname.endsWith("/")?pathname:pathname+"/"
  return {path:normalized}
}

export function extractReferences(mdx) {
  const found=[]
  // Markdown inline links and images; full MDX expressions require a rendered-HTML pass.
  const markdown=/(!?)\[[^\]]*\]\(\s*(?:<([^>]+)>|([^\s)]+))(?:\s+["'][^"']*["'])?\s*\)/gu
  for(const match of mdx.matchAll(markdown)){
    found.push({kind:match[1]==="!"?"image":"link",href:match[2]??match[3]})
  }
  // Explicit HTML/JSX string literals.
  const html=/<(?:a|img|source|video)\b[^>]*?\s(href|src|poster)=["']([^"']+)["'][^>]*>/giu
  for(const match of mdx.matchAll(html)){
    found.push({kind:match[1]==="href"?"link":"image",href:match[2]})
  }
  return found
}

export function checkReferences({refs,base,siteUrl,routes,assetExists}) {
  const errors=[]
  const routeSet=new Set(routes)
  for(const ref of refs){
    const target=normalizePath(ref.href,base,siteUrl)
    if(!target)continue
    if(target.invalid){errors.push("Invalid internal URL: "+ref.href);continue}
    if(target.asset) {
      if(!assetExists(target.asset))errors.push("Missing local asset: "+target.asset)
    } else if(!routeSet.has(target.path)) {
      errors.push("Broken internal link: "+ref.href+" (resolved "+target.path+")")
    }
  }
  return errors
}

export function checkSources({sources,body,frontmatter,published}) {
  const errors=[]
  if(!published)return errors
  if(!Array.isArray(sources)||sources.length===0) errors.push("Missing documented article sources")
  for(const source of sources??[]) {
    let hostname=""
    try { hostname=new URL(source.url).hostname.toLowerCase() }
    catch { errors.push("Invalid source URL");continue }
    if(placeholderHosts.has(hostname)||hostname.endsWith(".example")){
      errors.push("Placeholder source domain: "+hostname)
    }
    if(warningText.test(source.title))errors.push("Placeholder source title: "+source.title)
  }
  if(warningText.test(body))errors.push("Article contains review/template placeholder text")
  if(!frontmatter.lastVerified)errors.push("Published article missing lastVerified")
  if(!frontmatter.seoTitle&&!frontmatter.title)errors.push("Missing search result title")
  if(!frontmatter.seoDescription&&!frontmatter.description)errors.push("Missing search result description")
  if(frontmatter.author&&warningText.test(frontmatter.author))errors.push("Placeholder article author")
  return errors
}

export function checkHistory(currentPaths,history,redirects,requireBaseline) {
  const errors=[]
  const current=new Set(currentPaths)
  const historic=new Set(history)
  const map=new Map()
  if(requireBaseline && !history.length) {
    errors.push("No route baseline: run npm run seo:record-routes before first publication")
  }
  if(history.length!==historic.size)errors.push("Duplicate entries in historical route registry")
  for(const old of history)if(!routePattern.test(old))errors.push("Invalid historical URL: "+old)
  for(const rule of redirects){
    if(!routePattern.test(rule.from)||!routePattern.test(rule.to)){
      errors.push("Invalid redirect path: "+JSON.stringify(rule));continue
    }
    if(rule.from==="/en/" || rule.from.startsWith("/en/")) {
      errors.push("English /en/* aliases are reserved by the static build")
    }
    if(map.has(rule.from))errors.push("Duplicate redirect source: "+rule.from)
    if(current.has(rule.from))errors.push("Redirect conflicts with live URL: "+rule.from)
    if(rule.from===rule.to)errors.push("Redirect loop: "+rule.from)
    if(rule.status!==301 && rule.status!==308)errors.push("Redirect must use 301 or 308: "+rule.from)
    map.set(rule.from,rule.to)
  }
  for(const old of history){
    if(!current.has(old) && !map.has(old)) errors.push("Previously indexed URL removed without redirect: "+old)
  }
  for(const [from,to] of map){
    if(!current.has(to))errors.push("Redirect destination is not a published route: "+from+" -> "+to)
    if(map.has(to))errors.push("Redirect chain not allowed: "+from+" -> "+to)
  }
  if(redirects.length>1997)errors.push("Cloudflare _redirects limit exceeded (reserve three /en alias rules)")
  return errors
}

export function renderRedirects(redirects) {
  // Generated /en aliases have priority and reserve three rules.
  return [
    "/en / 308",
    "/en/ / 308",
    "/en/* /:splat 308",
    ...redirects.map(r=>r.from+" "+r.to+" "+r.status),
  ].join("\n")+"\n"
}

export function readHtmlMeta(html) {
  const links=[...html.matchAll(/<link\b[^>]*>/giu)].map(x=>x[0])
  const attrs=(tag)=>Object.fromEntries(
    [...tag.matchAll(/([a-z][\w-]*)=["']([^"']*)["']/giu)].map(x=>[x[1].toLowerCase(),x[2]])
  )
  const tags=links.map(attrs)
  const canonical=tags.find(x=>x.rel==="canonical")?.href
  const hreflangs=tags.filter(x=>x.rel==="alternate" && x.hreflang).map(x=>({locale:x.hreflang,href:x.href}))
  const robots=[...html.matchAll(/<meta\b[^>]*>/giu)].map(x=>attrs(x[0]))
    .find(x=>x.name==="robots")?.content??""
  return {canonical,hreflangs,robots}
}

export function localAssetPath(asset) {
  if(!asset.startsWith("/") || asset.includes("\\") || asset.includes("\0"))return null
  const normalized=path.posix.normalize(asset)
  if(!normalized.startsWith("/") || normalized.startsWith("/../") || normalized.includes("/../"))return null
  return normalized
}
