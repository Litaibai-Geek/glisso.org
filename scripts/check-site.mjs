import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
const json=(name)=>JSON.parse(readFileSync(name,"utf8"))
const config=json("src/config/site.config.json")
const plan=json("content/generated/site-plan.json")
const manifest=json("content/generated/content-manifest.json")
assert.equal(config.site.name,plan.site.name,"Site name mismatch")
assert.equal(config.site.description,plan.site.description,"Site description mismatch")
if(config.site.url && plan.site.siteUrl) {
  assert.equal(config.site.url.replace(/\/$/u,""),plan.site.siteUrl.replace(/\/$/u,""),
    "Canonical URL mismatch")
}
const sections=new Map(plan.sections.map(s=>[s.slug,s]))
for(const entry of manifest) {
  assert.ok(sections.has(entry.section),"Missing section: "+entry.slug)
  if(entry.status==="published") {
    assert.equal(sections.get(entry.section).status,"published",
      "Published article belongs to unpublished section: "+entry.slug)
  }
}
if(config.publishing.enabled) {
  assert.ok(config.site.url && config.site.contactEmail,"Missing public URL or contact")
  assert.ok(config.seo.home.title && config.seo.home.description,"Missing home SEO")
  for(const locale of config.i18n.indexedLocales) {
    const pages=config.localized[locale]?.pages
    assert.ok(pages,"Missing localized pages for "+locale)
    for(const page of Object.values(pages)) {
      assert.ok(!page.paragraphs.some(p=>p.includes("[REVIEW REQUIRED]")),
        "Unreviewed legal/editorial page in "+locale)
    }
  }
  assert.ok(manifest.some(e=>e.status==="published"),"No published articles")
}
console.log("Site configuration consistency and publication gate passed.")
