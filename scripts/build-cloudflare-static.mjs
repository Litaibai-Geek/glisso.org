import { spawnSync } from "node:child_process"
import { existsSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs"
import path from "node:path"
import { renderRedirects } from "./lib/seo-audit.mjs"

const root = process.cwd()
const out = path.join(root, "out")
const hidden = []
// Refuse to run if an earlier interrupted export left renamed source files.
for (const relative of ["src/proxy.ts", "src/app/api/indexnow-key/route.ts"]) {
  const backup = path.join(root, relative + ".static-export-disabled")
  if (existsSync(backup)) {
    throw new Error("Interrupted static export backup found: " + backup +
      ". Run npm run restore:static-routes before rebuilding.")
  }
}

// Check release gates **before** touching source files so an audit failure
// cannot leave the local checkout with hidden routes.
const runner = process.platform === "win32" ? "npm.cmd" : "npm"
for (const task of ["check:site", "check:content", "check:seo"]) {
  const check = spawnSync(runner, ["run", task], {
    cwd: root, stdio: "inherit", shell: process.platform === "win32",
  })
  if (check.error) throw check.error
  if (check.status !== 0) throw new Error("Preflight failed: " + task)
}

try {
  // Static export cannot include Next Proxy or runtime-only API handlers.
  for (const relative of ["src/proxy.ts", "src/app/api/indexnow-key/route.ts"]) {
    const original = path.join(root, relative)
    if (!existsSync(original)) continue
    const backup = original + ".static-export-disabled"
    if (existsSync(backup)) {
      throw new Error("Existing static build backup: " + backup)
    }
    renameSync(original, backup)
    hidden.push([original, backup])
  }

  // Discard any previous artifact before producing a new immutable snapshot.
  rmSync(out, { recursive: true, force: true })
  const result = spawnSync(runner, ["run", "build-local"], {
    cwd: root,
    env: {
      ...process.env,
      GAME_MODE_STATIC_EXPORT: "1",
      NEXT_PUBLIC_GAME_MODE_STATIC_EXPORT: "1",
    },
    stdio: "inherit",
    shell: process.platform === "win32",
  })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error("Next static export build failed")

  // Preserve existing unprefixed English canonical URLs.
  const english = path.join(out, "en")
  if (!existsSync(english)) throw new Error("Missing default-locale export out/en")
  for (const name of readdirSync(english)) {
    const target = path.join(out, name)
    if (existsSync(target)) throw new Error("Asset collision: " + target)
    renameSync(path.join(english, name), target)
  }
  rmSync(english, { recursive: true })

  const redirectRules = JSON.parse(
    readFileSync(path.join(root, "config", "redirects.json"), "utf8"),
  )
  writeFileSync(path.join(out, "_redirects"), renderRedirects(redirectRules))
  writeFileSync(path.join(out, "_headers"),
    "/_next/static/*\n  Cache-Control: public, max-age=31536000, immutable\n\n/*\n  X-Content-Type-Options: nosniff\n")

  if (process.env.INDEXNOW_KEY) {
    const key = process.env.INDEXNOW_KEY
    if (!/^[a-zA-Z0-9_-]{8,128}$/u.test(key)) throw new Error("Invalid INDEXNOW_KEY")
    writeFileSync(path.join(out, key + ".txt"), key)
  }
  console.log("Cloudflare static assets ready: out/")
} finally {
  for (const [original, backup] of hidden.reverse()) {
    if (existsSync(backup)) {
      if (existsSync(original)) throw new Error("Cannot restore: " + original)
      renameSync(backup, original)
    }
  }
}
