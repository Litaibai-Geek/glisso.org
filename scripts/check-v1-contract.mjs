import fs from "node:fs"
import path from "node:path"
import { inventory } from "./lib/seo-audit.mjs"

const root=process.cwd()
const read=name=>JSON.parse(fs.readFileSync(path.join(root,name),"utf8"))
const config=read("src/config/site.config.json")
const redirects=read("config/redirects.json")
const baseline=read("config/route-registry.json")
const issues=[]
const warn=[]
const check=(condition,message)=>{if(!condition)issues.push(message)}

check(config.i18n.locales.includes(config.i18n.defaultLocale),"Default locale is not enabled")
check(config.i18n.indexedLocales.every(x=>config.i18n.locales.includes(x)),
  "Indexed locale is not enabled")
check(config.i18n.locales.length===new Set(config.i18n.locales).size,
  "Duplicate enabled locales")
check(!(config.i18n.locales.length>1 && config.i18n.localePrefix==="never"),
  "localePrefix=never breaks static localized paths")
check(fs.existsSync(path.join(root,"wrangler.static.jsonc")),
  "Missing Cloudflare assets-only config")
const wrangler=fs.readFileSync(path.join(root,"wrangler.static.jsonc"),"utf8")
check(!/"main"\s*:/u.test(wrangler),"Static Wrangler config must not deploy a Worker script")
check(/"run_worker_first"\s*:\s*false/u.test(wrangler),
  "Static Wrangler config must have run_worker_first=false")
const artifactScript=fs.readFileSync(path.join(root,"scripts/build-cloudflare-static.mjs"),"utf8")
check(artifactScript.includes("renderRedirects(redirectRules)"),
  "Static build must write Cloudflare redirects")
check(artifactScript.includes('["check:site", "check:content", "check:seo"]'),
  "Static build must run three local safety gates")
check(!fs.existsSync(path.join(root,"src/proxy.ts.static-export-disabled")),
  "Stale proxy backup: npm run restore:static-routes")
check(!fs.existsSync(path.join(root,"src/app/api/indexnow-key/route.ts.static-export-disabled")),
  "Stale IndexNow backup: npm run restore:static-routes")

const localized=config.i18n.locales.map(locale=>{
  const directory=locale===config.i18n.defaultLocale
    ? "content/generated" : "content/generated/locales/"+locale
  const plan=read(directory+"/site-plan.json")
  const manifest=read(directory+"/content-manifest.json")
  check(plan.site.locale===locale,"Wrong plan locale: "+locale)
  const active=new Set(plan.sections.filter(section=>section.status==="published")
    .map(section=>section.slug))
  for(const item of manifest){
    if(item.status==="published" && !active.has(item.section))
      issues.push(locale+": Published article in unpublished section: "+item.url)
  }
  return {locale,plan,manifest}
})
const {output,indexed}=inventory(config,localized)
check(output.length===new Set(output.map(p=>p.path)).size,"Duplicate output URL")
check(indexed.length===new Set(indexed.map(p=>p.path)).size,"Duplicate indexed URL")
if(config.publishing.enabled && !baseline.routes?.length)
  issues.push("Missing historical URL baseline; run npm run seo:record-routes")
if(!config.publishing.enabled)warn.push("Starter/draft mode; all HTML must remain noindex")
if(!output.length)issues.push("No static HTML routes planned")
if(redirects.some(x=>!x.from || !x.to))issues.push("Invalid redirect entries")

const report={
  gate:"T06 V1 source contract (no build, no deployment)",
  status:issues.length?"FAIL":"PASS",
  enabledLocales:config.i18n.locales,
  publishedRouteCount:output.length,
  indexedRouteCount:indexed.length,
  adsProvider:config.ads.provider,adsEnabled:config.ads.enabled,
  errors:issues,warnings:warn,
}
console.log(JSON.stringify(report,null,2))
if(issues.length)process.exitCode=1
