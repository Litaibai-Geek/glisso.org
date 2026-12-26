import { test } from "node:test"
import assert from "node:assert/strict"
import { validateInput, assertUntouchedTemplate, createSite } from "./lib/game-site-init.mjs"

const input={
  site:{name:"Example Quest Wiki",domain:"examplequest.wiki",description:"Independent guides."},
  game:{name:"Example Quest",genre:"action-rpg",status:"upcoming",platforms:["PC"]},
  locales:["en"],
}
const config={
  site:{name:"Game Guide"},publishing:{enabled:false},
  i18n:{locales:["en","ja"],indexedLocales:["en"]},
  brand:{},seo:{},localized:{},navigation:{},legal:{links:[]},ads:{},
}
const manifest=["template-content-checklist","article-metadata-preview","related-content-preview"]
  .map(slug=>({slug}))
test("initializer rejects non-English launch locales",()=>{
  assert.throws(()=>validateInput({...input,locales:["en","ja"]}),/English-only/)
})
test("initializer protects an existing game site",()=>{
  assert.throws(()=>assertUntouchedTemplate(
    {...config,site:{name:"Actual Game"}},{site:{topic:"your topic"}},manifest,
  ),/Refused/)
})
test("initializer generates unpublished English draft scaffold",()=>{
  const valid=validateInput(input)
  assertUntouchedTemplate(config,{site:{topic:"your topic"}},manifest)
  const result=createSite(valid,config,"2026-10-28T00:00:00.000Z")
  assert.equal(result["src/config/site.config.json"].publishing.enabled,false)
  assert.deepEqual(result["src/config/site.config.json"].i18n.locales,["en"])
  assert.deepEqual(result["content/generated/content-manifest.json"],[])
  assert.ok(result["content/generated/site-plan.json"].sections.every(s=>s.status==="draft"))
  assert.match(result["src/config/site.config.json"].localized.en.pages.privacy.paragraphs[0],/REVIEW REQUIRED/)
  assert.equal(result["data/game.json"].verified,false)
})

test("initializer supports mini-game preset with game-stage, faq and hubs",()=>{
  const miniInput={
    site:{name:"QB Read Online",domain:"qbreadonline.com",description:"Play QB Read Challenge free in your browser."},
    game:{name:"QB Read Challenge",genre:"mini-game",status:"released",platforms:["Web"]},
    play:{mode:"component",componentKey:"qb-read-demo",aspectRatio:"16/9"},
    locales:["en"],
  }
  const valid=validateInput(miniInput)
  const result=createSite(valid,config,"2026-12-24T00:00:00.000Z")
  const types=result["content/generated/site-plan.json"].homepage.modules.map(m=>m.type)
  assert.deepEqual(types,["game-stage","faq","game-hubs"])
  assert.equal(result["content/generated/site-plan.json"].homepage.modules[0].stageMode,"component")
  assert.equal(result["content/generated/site-plan.json"].homepage.modules[0].componentKey,"qb-read-demo")
  assert.match(result["src/config/site.config.json"].seo.home.title,/Play Free Online/)
  assert.equal(result["data/game.json"].genre,"mini-game")
})
