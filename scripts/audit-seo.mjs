import fs from "node:fs"
import path from "node:path"
import matter from "gray-matter"
import {
  checkHistory, checkReferences, checkSources, extractReferences, inventory,
  localAssetPath, readHtmlMeta, sitePath,
} from "./lib/seo-audit.mjs"

const root = process.cwd()
const showJson = process.argv.includes("--json")
const checkOut = process.argv.includes("--out")
const errors=[]
const warnings=[]
const json = relative=>JSON.parse(fs.readFileSync(path.join(root,relative),"utf8"))
const config = json("src/config/site.config.json")
const redirects = json("config/redirects.json")
const registry = json("config/route-registry.json")
const baseUrl = config.site.url ?? process.env.NEXT_PUBLIC_SITE_URL

const locales=config.i18n.locales.map(locale=>{
  const rootDir=locale===config.i18n.defaultLocale
    ? "content/generated" : "content/generated/locales/"+locale
  return {
    locale,
    rootDir,
    plan:json(rootDir+"/site-plan.json"),
    manifest:json(rootDir+"/content-manifest.json"),
  }
})
const {output,indexed}=inventory(config,locales)
const routes=output.map(x=>x.path)
const unique=new Set(routes)
if(unique.size!==routes.length)errors.push("Duplicate output routes")
const currentIndexed=indexed.map(x=>x.path)
if(!config.i18n.indexedLocales.every(x=>config.i18n.locales.includes(x)))
  errors.push("Indexed locales must be enabled")
if(!Array.isArray(registry.routes)||registry.version!==1)
  errors.push("Invalid config/route-registry.json")
if(!Array.isArray(redirects))errors.push("config/redirects.json must be an array")

if(config.publishing.enabled && Array.isArray(registry.routes)&&Array.isArray(redirects)){
  errors.push(...checkHistory(currentIndexed,registry.routes,redirects,config.publishing.enabled))
}

function localExists(asset) {
  const normalized=localAssetPath(asset)
  if(!normalized)return false
  const relative=normalized.replace(/^\//u,"")
  const candidates=[path.join(root,"public",relative)]
  if(checkOut)candidates.push(path.join(root,"out",relative))
  return candidates.some(filename=>fs.existsSync(filename) && fs.statSync(filename).isFile())
}
const emit=(location,problems,severity="error")=>{
  for(const issue of problems){
    (severity==="error"?errors:warnings).push(location+": "+issue)
  }
}
const strict = config.publishing.enabled
if(strict){
  for(const rule of redirects){
    if(routes.includes(rule.from))errors.push("Redirect overrides an exported HTML route: "+rule.from)
  }
}

for(const {locale,rootDir,plan,manifest} of locales) {
  const localeStrict = strict && config.i18n.indexedLocales.includes(locale)
  const publishedSections=new Set(
    plan.sections.filter(x=>x.status==="published").map(x=>x.slug)
  )
  const sectionPaths=new Set(plan.sections.filter(x=>x.status==="published")
    .map(x=>sitePath("/"+x.slug+"/",locale,config.i18n.defaultLocale)))
  const publishedEntries=manifest.filter(x=>x.status==="published" && publishedSections.has(x.section))
  if(localeStrict){
    for(const entry of manifest){
      if(entry.status==="published" && !publishedSections.has(entry.section)){
        errors.push("Published article has an unpublished section: "+locale+" "+entry.url)
      }
    }
  }
  const publicPaths=routes

  const shell=config.localized[locale]?.navigation?.items?.length
    ? config.localized[locale].navigation.items : plan.navigation
  const localizeShellHref=(href)=>{
    if(!href.startsWith("/") || href.startsWith("//"))return href
    if(/\.[a-z0-9]+(?:[?#]|$)/iu.test(href))return href
    if(href.startsWith("/"+locale+"/"))return href
    return sitePath(href,locale,config.i18n.defaultLocale)
  }
  emit("Navigation "+locale,checkReferences({
    refs:shell.map(x=>({kind:"link",href:localizeShellHref(x.href)})),
    base:sitePath("/",locale,config.i18n.defaultLocale),
    routes:publicPaths,siteUrl:baseUrl,assetExists:localExists,
  }),localeStrict?"error":"warning")

  const modules=plan.homepage?.modules??[]
  const moduleImages=modules.flatMap(mod=>[
    ...(mod.videos??[]).filter(item=>item.thumbnailUrl).map(item=>({kind:"image",href:item.thumbnailUrl})),
  ])
  emit("Homepage images "+locale,checkReferences({
    refs:moduleImages,base:sitePath("/",locale,config.i18n.defaultLocale),
    routes:publicPaths,siteUrl:baseUrl,assetExists:localExists,
  }),localeStrict?"error":"warning")
  const moduleLinks=modules.flatMap(mod=>[
    ...[mod.primaryCta,mod.secondaryCta].filter(Boolean).map(x=>({kind:"link",href:x.href})),
    ...(mod.items??[]).map(x=>({kind:"link",href:x.href})),
    ...(mod.faqItems??[]).filter(x=>x.href).map(x=>({kind:"link",href:x.href})),
  ])
  emit("Homepage "+locale,checkReferences({
    refs:moduleLinks.map(x=>({...x,href:localizeShellHref(x.href)})),base:sitePath("/",locale,config.i18n.defaultLocale),
    routes:publicPaths,siteUrl:baseUrl,assetExists:localExists,
  }),localeStrict?"error":"warning")

  for(const module of modules){
    if(module.section && !publishedSections.has(module.section) && localeStrict)
      errors.push("Homepage "+locale+" refers to unpublished section: "+module.section)
    for(const slug of module.slugs??[]){
      if(!publishedEntries.some(entry=>entry.slug===slug)&&localeStrict)
        errors.push("Homepage "+locale+" features unpublished article: "+slug)
    }
  }

  for(const entry of publishedEntries) {
    const filename=path.join(root,rootDir,"articles",entry.slug+".mdx")
    if(!fs.existsSync(filename)){errors.push("Missing MDX "+filename);continue}
    const source=fs.readFileSync(filename,"utf8")
    const parsed=matter(source)
    const route=sitePath(entry.url,locale,config.i18n.defaultLocale)
    emit(route,checkSources({
      sources:parsed.data.sources,body:parsed.content,
      frontmatter:parsed.data,published:true,
    }),localeStrict?"error":"warning")
    emit(route,checkReferences({
      refs:extractReferences(parsed.content),
      base:route,siteUrl:baseUrl,routes:publicPaths,assetExists:localExists,
    }),localeStrict?"error":"warning")
    if(parsed.data.image){
      const img=typeof parsed.data.image==="string"?parsed.data.image:parsed.data.image.src
      if(img)emit(route,checkReferences({
        refs:[{kind:"image",href:img}],base:route,siteUrl:baseUrl,
        routes:publicPaths,assetExists:localExists,
      }),localeStrict?"error":"warning")
    }
  }

  // This is a consistency check: indexed locales must have real, published article
  // equivalents. It does not assume every locale has the same URL slugs.
  if(strict && config.i18n.indexedLocales.includes(locale) && publishedEntries.length===0){
    errors.push("Indexed locale has no published articles: "+locale)
  }
  if(strict && config.i18n.indexedLocales.includes(locale) && !sectionPaths.size){
    errors.push("Indexed locale has no published sections: "+locale)
  }
}

if(strict){
  const refs=[config.brand.logo,config.brand.favicon,config.seo.socialImage].filter(Boolean)
    .map(href=>({kind:"image",href}))
  emit("Site assets",checkReferences({
    refs,base:"/",siteUrl:baseUrl,routes,assetExists:localExists,
  }))
}

if(checkOut){
  const out=path.join(root,"out")
  if(!fs.existsSync(out)){errors.push("No out/ directory: build assets before --out")}
  else {
    for(const route of output) {
      const filename=path.join(out,route.path.replace(/^\/|\/$/gu,""),"index.html")
      if(!fs.existsSync(filename)){errors.push("Missing exported HTML: "+route.path);continue}
      const html=fs.readFileSync(filename,"utf8")
      const meta=readHtmlMeta(html)
      const renderedLinks=[...html.matchAll(/<a\b[^>]*?\bhref=["']([^"']+)["'][^>]*>/giu)]
        .map(match=>({kind:"link",href:match[1]}))
      emit("HTML "+route.path,checkReferences({
        refs:renderedLinks,base:route.path,siteUrl:baseUrl,routes,assetExists:localExists,
      }),config.publishing.enabled && config.i18n.indexedLocales.includes(route.locale)
        ? "error" : "warning")
      const expectedCanonical=baseUrl
        ? new URL(route.path,baseUrl).href : undefined
      if(config.publishing.enabled && config.i18n.indexedLocales.includes(route.locale) && expectedCanonical && meta.canonical!==expectedCanonical)
        errors.push("Wrong canonical for "+route.path+": "+String(meta.canonical))
      const shouldIndex=config.publishing.enabled &&
        config.i18n.indexedLocales.includes(route.locale)
      if(!shouldIndex && !/\bnoindex\b/iu.test(meta.robots))
        errors.push("Unpublished/disabled locale missing noindex: "+route.path)
      if(shouldIndex && /\bnoindex\b/iu.test(meta.robots))
        errors.push("Indexed route has noindex: "+route.path)
      if(shouldIndex){
        for(const alt of meta.hreflangs){
          if(alt.locale==="x-default")continue
          if(baseUrl && new URL(alt.href).hostname!==new URL(baseUrl).hostname)
            errors.push("Hreflang points off-site: "+route.path+" "+alt.href)
          if(!config.i18n.indexedLocales.includes(alt.locale))
            errors.push("Hreflang references unindexed locale: "+route.path+" "+alt.locale)
          if(baseUrl && alt.href.startsWith(baseUrl) &&
             !currentIndexed.includes(new URL(alt.href).pathname))
            errors.push("Hreflang references missing route: "+route.path+" "+alt.href)
        }
      }
    }
    const sitemapFile=path.join(out,"sitemap.xml")
    if(!fs.existsSync(sitemapFile))errors.push("Missing out/sitemap.xml")
    else {
      const xml=fs.readFileSync(sitemapFile,"utf8")
      const actual=[...xml.matchAll(/<loc>([^<]+)<\/loc>/gu)]
        .map(m=>m[1].replace(/&amp;/gu,"&"))
      const expected=baseUrl?currentIndexed.map(p=>new URL(p,baseUrl).href):[]
      for(const url of expected)if(!actual.includes(url))errors.push("Missing sitemap entry: "+url)
      for(const url of actual)if(!expected.includes(url))errors.push("Unexpected sitemap entry: "+url)
    }
    const redirectFile=path.join(out,"_redirects")
    if(!fs.existsSync(redirectFile))errors.push("Missing out/_redirects")
    else for(const rule of redirects){
      const line=rule.from+" "+rule.to+" "+rule.status
      if(!fs.readFileSync(redirectFile,"utf8").split(/\r?\n/u).includes(line))
        errors.push("Missing deployment redirect: "+line)
    }
  }
}

const report={passed:errors.length===0,outputRoutes:output.length,indexedRoutes:indexed.length,
  errors,warnings,checks:{staticOutput:checkOut,externalHttp:"not attempted",mdxLinks:"inline and HTML literal references"}}
if(showJson)console.log(JSON.stringify(report,null,2))
else {
  console.log("SEO audit: "+(report.passed?"PASS":"FAIL")+
    " | output routes "+report.outputRoutes+" | indexed "+report.indexedRoutes)
  for(const message of warnings)console.warn("WARN "+message)
  for(const message of errors)console.error("ERROR "+message)
}
if(errors.length)process.exitCode=1
