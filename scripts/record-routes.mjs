import fs from "node:fs"
import path from "node:path"
import { inventory } from "./lib/seo-audit.mjs"

const json = file=>JSON.parse(fs.readFileSync(path.resolve(file),"utf8"))
const config=json("src/config/site.config.json")
if(!config.publishing.enabled){
  console.error("Enable publishing only after editorial review before recording live URLs.")
  process.exit(1)
}
const langs=config.i18n.locales.map(locale=>{
  const dir=locale===config.i18n.defaultLocale?"content/generated":"content/generated/locales/"+locale
  return {
    locale,
    plan:json(dir+"/site-plan.json"),
    manifest:json(dir+"/content-manifest.json"),
  }
})
const now=inventory(config,langs).indexed.map(x=>x.path)
const file=path.resolve("config/route-registry.json")
const registry=json(file)
if(registry.version!==1||!Array.isArray(registry.routes))throw new Error("Bad route registry")
const prev=new Set(registry.routes)
const newRoutes=now.filter(p=>!prev.has(p))
if(!now.length)throw new Error("No indexed routes to record")
registry.routes=[...registry.routes,...newRoutes]
fs.writeFileSync(file,JSON.stringify(registry,null,2)+"\n")
console.log("Recorded "+newRoutes.length+" new URLs; retained "+prev.size+" previous URLs.")
console.log("Review git diff before committing. Removed paths still require redirects.")
