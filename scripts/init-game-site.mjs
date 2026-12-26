import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { assertUntouchedTemplate, createSite, validateInput } from "./lib/game-site-init.mjs"

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..")
const args=process.argv.slice(2)
const configPos=args.indexOf("--config")
const presetPos=args.indexOf("--preset")
const dryRun=args.includes("--dry-run")
const preset=presetPos>=0 ? args[presetPos+1] : undefined
if (configPos<0 || !args[configPos+1] ||
    (presetPos>=0 && !preset) ||
    args.some((arg,i)=>arg!=="--config" && arg!=="--dry-run" && arg!=="--preset" && i!==configPos+1 && i!==presetPos+1)) {
  console.error("Usage: npm run init:site -- --config ./config/mini-game.example.json [--preset mini-game] [--dry-run]")
  process.exit(2)
}
const json=(file)=>JSON.parse(readFileSync(path.join(root,file),"utf8"))
try {
  const inputFile=path.resolve(process.cwd(),args[configPos+1])
  const rawInput=JSON.parse(readFileSync(inputFile,"utf8"))
  if (preset) {
    rawInput.game={...rawInput.game,genre:rawInput.game?.genre??preset}
  }
  const spec=validateInput(rawInput)
  const config=json("src/config/site.config.json")
  const plan=json("content/generated/site-plan.json")
  const manifest=json("content/generated/content-manifest.json")
  assertUntouchedTemplate(config,plan,manifest)
  // Ensure sample MDX was not silently replaced with real writing.
  for (const row of manifest) {
    const file=path.join(root,"content/generated/articles",row.slug+".mdx")
    if (!existsSync(file) || row.contentRole!=="test content") {
      throw new Error("Starter article changed; refusing to reset manifest: "+row.slug)
    }
    const body=readFileSync(file,"utf8")
    if (!body.includes("author: Template editor") ||
        !body.includes("This is template test content.")) {
      throw new Error("Starter article changed; refusing to reset manifest: "+row.slug)
    }
  }
  if (existsSync(path.join(root,"data/game.json"))) {
    throw new Error("data/game.json already exists; refusing to overwrite.")
  }
  const outputs=createSite(spec,config)
  console.log("Game:",spec.game.name,"/ Profile:",spec.game.genre)
  for(const [filename,value] of Object.entries(outputs)){
    console.log((dryRun?"WOULD WRITE ":"WRITE ")+filename)
    if (!dryRun) {
      const location=path.join(root,filename)
      mkdirSync(path.dirname(location),{recursive:true})
      writeFileSync(location,JSON.stringify(value,null,2)+"\n")
    }
  }
  console.log(dryRun?
    "Dry run complete: no changes.":
    "Initialized as noindex drafts. Review site, legal pages, sources and content before enabling publication.")
} catch(error) {
  console.error("Initialization blocked:",error instanceof Error?error.message:String(error))
  process.exitCode=1
}
