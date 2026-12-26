import { test } from "node:test"
import assert from "node:assert/strict"
import {
  sitePath,inventory,extractReferences,checkReferences,checkSources,
  checkHistory,renderRedirects,readHtmlMeta,
} from "./seo-audit.mjs"

const config={publishing:{enabled:true},i18n:{
  locales:["en","ja"],indexedLocales:["en"],defaultLocale:"en",
}}
const langs=[
  {locale:"en",plan:{sections:[{
    slug:"guides",translationKey:"guides",status:"published",
  },{slug:"draft",translationKey:"draft",status:"draft"}]},
  manifest:[{slug:"quest",url:"/guides/quest/",section:"guides",status:"published",translationKey:"quest"},
    {slug:"unpublished",url:"/draft/unpublished/",section:"draft",status:"published",translationKey:"unpublished"}]},
  {locale:"ja",plan:{sections:[{slug:"guide",translationKey:"guides",status:"published"}]},
  manifest:[{slug:"quest-ja",url:"/guide/quest-ja/",section:"guide",status:"published",translationKey:"quest"}]},
]

test("locale URLs stay distinct without changing canonical English paths",()=>{
  assert.equal(sitePath("/guides/quest/","en"),"/guides/quest/")
  assert.equal(sitePath("/guide/quest-ja/","ja"),"/ja/guide/quest-ja/")
})
test("route inventory includes output pages but indexes only reviewed locale",()=>{
  const got=inventory(config,langs)
  assert.ok(got.output.some(x=>x.path==="/ja/guide/quest-ja/"))
  assert.ok(got.indexed.some(x=>x.path==="/guides/quest/"))
  assert.ok(!got.indexed.some(x=>x.path.startsWith("/ja/")))
  assert.ok(!got.output.some(x=>x.path.includes("/draft/")))
})
test("historical pages must remain alive or have a direct redirect",()=>{
  const live=["/","/guides/","/guides/new/"]
  assert.match(checkHistory(live,["/","/guides/old/"],[],true).join(" "),/without redirect/)
  assert.deepEqual(checkHistory(live,["/","/guides/old/"],
    [{from:"/guides/old/",to:"/guides/new/",status:301}],true),[])
})
test("redirects reject loops, chains, duplicates and live URL collision",()=>{
  const errors=checkHistory(["/","/new/"],["/old/"],[
    {from:"/old/",to:"/new/",status:301},
    {from:"/new/",to:"/old/",status:308},
  ],true)
  assert.ok(errors.some(x=>x.includes("conflicts with live")))
  assert.ok(errors.some(x=>x.includes("chain")))
  assert.match(checkHistory(["/"],[],[{from:"/a/",to:"/a/",status:301}],false).join(" "),/loop/)
})
test("Cloudflare redirect lines include canonical aliases and explicit historical rules",()=>{
  const output=renderRedirects([{from:"/old/",to:"/new/",status:301}])
  assert.match(output,/\/en\/\* \/:splat 308/u)
  assert.ok(output.includes("/old/ /new/ 301"))
})
test("markdown and literal HTML references catch missing links and assets",()=>{
  const refs=extractReferences("See [guide](/guides/missing/) and ![map](/images/map.png) <a href='/guides/quest/'>Quest</a>")
  const errors=checkReferences({
    refs,base:"/guides/quest/",siteUrl:"https://demo.wiki",
    routes:["/guides/quest/"],assetExists:()=>false,
  })
  assert.ok(errors.some(x=>x.includes("Broken internal link")))
  assert.ok(errors.some(x=>x.includes("Missing local asset")))
})
test("sources require actual published evidence and review metadata",()=>{
  const errors=checkSources({
    sources:[{title:"Placeholder source",url:"https://example.com/foo"}],
    body:"[REVIEW REQUIRED] Add original instructions.",
    frontmatter:{author:"Template editor",title:"A",description:"B"},
    published:true,
  })
  assert.ok(errors.some(x=>x.includes("Placeholder source domain")))
  assert.ok(errors.some(x=>x.includes("lastVerified")))
  assert.deepEqual(checkSources({sources:[],body:"",frontmatter:{},published:false}),[])
})
test("HTML metadata parsing reads canonical, alternate locales and robots",()=>{
  const actual=readHtmlMeta('<link rel="canonical" href="https://demo.wiki/guide/"><link rel="alternate" hreflang="ja" href="https://demo.wiki/ja/guide/"><meta name="robots" content="noindex, follow">')
  assert.equal(actual.canonical,"https://demo.wiki/guide/")
  assert.equal(actual.hreflangs[0].locale,"ja")
  assert.match(actual.robots,/noindex/u)
})
