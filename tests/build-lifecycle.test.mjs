import assert from "node:assert/strict"
import { cp, readFile, stat, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
import { test } from "node:test"
import { build } from "../scripts/build.mjs"
import { cleanupOutput, output, read, root } from "./helpers.mjs"

test("build removes stale routes", async (t) => {
  await cleanupOutput()
  t.after(cleanupOutput)
  await build({ outputDirectory: output })
  await writeFile(resolve(output, "routes/obsolete.html"), "stale")
  await build({ outputDirectory: output })
  await assert.rejects(stat(resolve(output, "routes/obsolete.html")), { code: "ENOENT" })
})

test("missing GIF preserves the previous successful build", async (t) => {
  await cleanupOutput()
  t.after(cleanupOutput)
  await build({ outputDirectory: output })

  const fixtureContent = resolve(output, "fixture-content")
  await cp(resolve(root, "content"), fixtureContent, { recursive: true })
  const post = resolve(fixtureContent, "blogs/url-pattern.md")
  await writeFile(post, (await readFile(post, "utf8")).replace('gif: "skeleton.gif"', 'gif: "missing-test-asset.gif"'))

  const previousListing = await read("routes/articles/index.html")
  await assert.rejects(
    build({ contentDirectory: fixtureContent, outputDirectory: output }),
    /url-pattern\.md: GIF asset not found: assets\/missing-test-asset\.gif/,
  )
  assert.equal(await read("routes/articles/index.html"), previousListing)
})

test("hidden articles have routes but no cards, while work in progress is omitted", async (t) => {
  await cleanupOutput()
  t.after(cleanupOutput)

  const fixtureContent = resolve(output, "fixture-content")
  await cp(resolve(root, "content"), fixtureContent, { recursive: true })
  const hiddenPost = resolve(fixtureContent, "blogs/url-pattern.md")
  const draftPost = resolve(fixtureContent, "blogs/scroll-controls.md")
  await writeFile(hiddenPost, (await readFile(hiddenPost, "utf8")).replace('status: "published"', 'status: "hidden"'))
  await writeFile(draftPost, (await readFile(draftPost, "utf8")).replace('status: "published"', 'status: "work-in-progress"'))

  await build({ contentDirectory: fixtureContent, outputDirectory: output })
  const listing = await read("routes/articles/index.html")
  assert.doesNotMatch(listing, /href="\.\/articles\/url-pattern"/)
  assert.doesNotMatch(listing, /href="\.\/articles\/scroll-controls"/)
  assert.match(await read("routes/articles/url-pattern.html"), /URL Pattern API/)
  await assert.rejects(read("routes/articles/scroll-controls.html"), { code: "ENOENT" })
})
