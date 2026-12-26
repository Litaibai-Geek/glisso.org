import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { chromium } from "@playwright/test"

const base = process.env.STATIC_PREVIEW_URL ?? "http://127.0.0.1:8787"
const browser = await chromium.launch({ headless: true })
const page = await browser.newPage()
const errors = []

page.on("pageerror", (error) => errors.push(error.message))

try {
  const home = await page.goto(base + "/")
  assert.equal(home?.status(), 200, "Homepage must return HTTP 200")
  assert.ok(await page.title(), "Homepage must have a title")
  const aboutLink = page.locator('a[href="/about/"]').first()
  assert.ok(await aboutLink.count(), "Missing default locale About link")
  await aboutLink.click()
  await page.waitForURL(base + "/about/")
  assert.equal((await page.locator("h1").count()) > 0, true)

  // The exported search index is a static JSON asset, not a Worker API.
  const indexResponse = await page.request.get(base + "/search-index/en.json")
  assert.equal(indexResponse.status(), 200, "Static English search index must be available")
  const index = await indexResponse.json()
  assert.equal(index.locale, "en")
  assert.equal(index.version, 1)
  assert.ok(Array.isArray(index.entries), "Search index must include entries")
  assert.ok(index.entries.every((entry) => entry.url.startsWith("/")),
    "Every result must point to a local route")

  await page.goto(base + "/")
  const enabled = JSON.parse(
    readFileSync("src/config/site.config.json", "utf8"),
  ).i18n.locales
  if (enabled.includes("ja")) {
    await page.locator("select").filter({ has: page.locator('option[value="ja"]') })
      .first().selectOption("ja")
    await page.waitForURL(base + "/ja/")
    assert.equal(await page.locator("html").getAttribute("lang"), "ja")
    const localizedAbout = await page.goto(base + "/ja/about/")
    assert.equal(localizedAbout?.status(), 200)
  }
  const rss = await page.request.get(base + "/rss.xml")
  // An unpublished starter template may intentionally serve 404 for RSS.
  assert.ok([200, 404].includes(rss.status()), "Unexpected RSS HTTP status")
  const missing = await page.request.get(base + "/a-route-that-does-not-exist/")
  assert.equal(missing.status(), 404)
  const englishAlias = await page.request.get(base + "/en/about/", {
    maxRedirects: 0,
  })
  assert.equal(englishAlias.status(), 308)
  assert.deepEqual(errors, [], "Browser errors: " + errors.join("; "))
  console.log("Static browser navigation and HTTP smoke checks passed.")
} finally {
  await browser.close()
}
