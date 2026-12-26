import { test } from "node:test"
import assert from "node:assert/strict"
import { buildSearchEntries } from "./search-index.mjs"

const plan={sections:[{slug:"bosses",label:"Bosses",status:"published"},
  {slug:"drafts",label:"Drafts",status:"draft"}]}
const manifest=[
  {slug:"boss-one",section:"bosses",status:"published",url:"/bosses/boss-one/",
    title:"Boss One",pageType:"boss",primaryKeyword:"boss one",secondaryKeywords:["weakness"],
    playerQuestion:"How do I win?"},
  {slug:"boss-two",section:"bosses",status:"draft",url:"/bosses/boss-two/",
    title:"Boss Two",pageType:"boss",primaryKeyword:"boss two",secondaryKeywords:[],
    playerQuestion:"How do I win?"},
  {slug:"hidden",section:"drafts",status:"published",url:"/drafts/hidden/",
    title:"Hidden",pageType:"guide",primaryKeyword:"hidden",secondaryKeywords:[],
    playerQuestion:"What is hidden?"},
]
test("search index includes only published entries in published sections",()=>{
  const output=buildSearchEntries({plan,manifest,locale:"en",defaultLocale:"en",
    readFrontmatter:()=>({title:"Verified boss",description:"Verified instructions"})})
  assert.equal(output.length,1)
  assert.equal(output[0].url,"/bosses/boss-one/")
  assert.equal(output[0].title,"Verified boss")
  assert.ok(output[0].keywords.includes("weakness"))
})
test("non-English results preserve their locale prefix",()=>{
  const output=buildSearchEntries({plan,manifest,locale:"ja",defaultLocale:"en",
    readFrontmatter:()=>({})})
  assert.equal(output.length,1)
  assert.equal(output[0].url,"/ja/bosses/boss-one/")
})
test("published article missing valid route is rejected",()=>{
  assert.throws(()=>buildSearchEntries({plan,manifest:[{...manifest[0],url:"/wrong/"}],
    locale:"en",defaultLocale:"en",readFrontmatter:()=>({})}),/Invalid search route/u)
})
