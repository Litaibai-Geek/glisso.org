import fs from "node:fs"
import path from "node:path"
import matter from "gray-matter"
import { buildSearchEntries } from "./lib/search-index.mjs"

const root = process.cwd()
const json = relative => JSON.parse(fs.readFileSync(path.join(root,relative),"utf8"))
const config = json("src/config/site.config.json")
const destination = path.join(root,"public","search-index")
// Remove indexes for previously enabled locales to avoid stale public assets.
fs.rmSync(destination,{recursive:true,force:true})
fs.mkdirSync(destination,{recursive:true})


for(const locale of config.i18n.locales) {
  const relative=locale===config.i18n.defaultLocale
    ? "content/generated" : "content/generated/locales/"+locale
  const contentDir=path.join(root,relative)
  const plan=json(relative+"/site-plan.json")
  const manifest=json(relative+"/content-manifest.json")
  const entries=buildSearchEntries({
    manifest,plan,locale,defaultLocale:config.i18n.defaultLocale,
    readFrontmatter:slug=>{
      const filename=path.join(contentDir,"articles",slug+".mdx")
      if(!fs.existsSync(filename))throw new Error("Missing published MDX: "+filename)
      return matter(fs.readFileSync(filename,"utf8")).data
    },
  })
  const index={version:1,locale,entries}
  fs.writeFileSync(path.join(destination,locale+".json"),JSON.stringify(index))
  console.log("Search index "+locale+": "+entries.length+" published entries")
}
