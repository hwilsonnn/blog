import assert from "node:assert/strict"
import { readdir } from "node:fs/promises"
import { resolve } from "node:path"
import { test } from "node:test"
import { root } from "./helpers.mjs"
import { click, setupSpa, deploymentBases } from "./spa-harness.mjs"

const projectCount = (await readdir(resolve(root, "content/projects")))
  .filter((file) => file.endsWith(".md")).length

for (const base of deploymentBases) {
  test(`SPA navigation at ${base || "root"}`, async (t) => {
    const deepPath = `${base}/articles/web-assembly?ref=test#intro`
    const redirect = `${base}/?p=${encodeURIComponent(deepPath)}`
    const { window, document, calls, jsErrors, settled } = await setupSpa(t, base, redirect)

    await settled("WebAssembly — hwilson.dev")
    assert.equal(window.location.pathname + window.location.search + window.location.hash, deepPath)
    assert.equal(window.lastAnchor, "intro")
    assert.equal(calls[0], `${base}/routes/articles/web-assembly.html`)
    assert.equal(document.querySelector('meta[name="description"]').content, "Why use Web Assembly")

    assert.ok(click(window, document.querySelector(".back-link a")))
    await settled("Articles — hwilson.dev")
    assert.ok(click(window, document.querySelector('a[href$="/articles/url-pattern"]')))
    await settled("URL Pattern API — hwilson.dev")

    window.history.back()
    await settled("Articles — hwilson.dev")
    window.history.forward()
    await settled("URL Pattern API — hwilson.dev")

    assert.ok(click(window, document.querySelector("nav a")))
    await settled("hwilson.dev")
    assert.ok(click(window, document.querySelector(`a[href="${base}/projects/"]`)))
    await settled("Projects — hwilson.dev")
    assert.equal(document.querySelectorAll("article").length, projectCount)
    assert.ok(click(window, document.querySelector(`a[href="${base}/projects/md-editor"]`)))
    await settled("Markdown Editor — hwilson.dev")

    assert.deepEqual(jsErrors, [])
  })
}
