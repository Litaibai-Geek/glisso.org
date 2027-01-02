import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"

const out = path.resolve("out")
const contentRoot = path.resolve("content/generated")
const siteConfig = JSON.parse(readFileSync(path.resolve("src/config/site.config.json"),"utf8"))
const locales = siteConfig.i18n.locales
const defaultLocale = siteConfig.i18n.defaultLocale
let routes = 0

function json(file) {
  return JSON.parse(readFileSync(file, "utf8"))
}
function verify(url) {
  const relative = url === "/" ? "" : url.replace(/^\/|\/$/gu, "")
  const file = path.join(out, relative, "index.html")
  assert.ok(existsSync(file), "Missing HTML: " + url)
  const html = readFileSync(file, "utf8")
  assert.match(html, /<!doctype html/i, "Invalid HTML: " + url)
  assert.match(html, /<title>/i, "Missing title: " + url)
  routes++
}

assert.ok(existsSync(out), "Run build:cloudflare-static first")
assert.ok(!existsSync(path.join(out, "en")), "English export must be unprefixed")
for (const locale of locales) {
  const dir = locale === defaultLocale ? contentRoot : path.join(contentRoot, "locales", locale)
  const prefix = locale === defaultLocale ? "" : "/" + locale
  const plan = json(path.join(dir, "site-plan.json"))
  const manifest = json(path.join(dir, "content-manifest.json"))
  const activeSections = new Set(plan.sections.filter(section => section.status === "published").map(section => section.slug))
  const pages = [
    "/", "/tempo-test/", "/rhythm-trainer/", "/rhythm-ear-training/",
    "/about/", "/contact/", "/privacy/", "/terms/", "/editorial-policy/",
    ...plan.sections.filter((section) => section.status === "published")
      .map((section) => "/" + section.slug + "/"),
    ...manifest.filter((entry) => entry.status === "published" && activeSections.has(entry.section)).map((entry) => entry.url),
  ]
  for (const page of pages) verify(prefix + page)

  // Confirm the client-side index contains exactly the published article routes.
  const indexFile = path.join(out, "search-index", locale + ".json")
  assert.ok(existsSync(indexFile), "Missing search index for " + locale)
  const index = json(indexFile)
  assert.equal(index.locale, locale, "Search locale mismatch")
  assert.equal(index.version, 1, "Unsupported search index version")
  const active = new Set(plan.sections.filter(section => section.status === "published")
    .map(section => section.slug))
  const expected = manifest.filter(entry => entry.status === "published" &&
    active.has(entry.section)).map(entry => prefix + entry.url).sort()
  const indexed = index.entries.map(entry => entry.url).sort()
  assert.deepEqual(indexed, expected, "Search index does not match published articles in " + locale)
}
for (const name of ["404.html", "sitemap.xml", "robots.txt", "llms.txt", "llms-full.txt", "_redirects", "_headers"]) {
  assert.ok(existsSync(path.join(out, name)), "Missing asset: " + name)
}
assert.match(readFileSync(path.join(out, "_redirects"), "utf8"),
  /\/en\/\* \/:splat 308/u)
console.log("Verified " + routes + " static HTML routes across " + locales.length + " locales.")

const audit = spawnSync(process.execPath, ["scripts/audit-seo.mjs", "--out"], { stdio: "inherit" })
if (audit.error) throw audit.error
assert.equal(audit.status, 0, "SEO output audit failed")
