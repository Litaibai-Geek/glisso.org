import { existsSync, renameSync } from "node:fs"
import path from "node:path"

const root=process.cwd()
const originals=["src/proxy.ts","src/app/api/indexnow-key/route.ts"]
let restored=0
let blocked=false
for(const relative of originals){
  const source=path.join(root,relative)
  const backup=source+".static-export-disabled"
  if(!existsSync(backup))continue
  if(existsSync(source)){
    blocked=true
    console.error("Refusing to overwrite an existing source file: "+source)
    continue
  }
  renameSync(backup,source)
  console.log("Restored "+relative)
  restored++
}
console.log("Static route recovery: "+restored+" file(s) restored.")
if(blocked)process.exitCode=1
