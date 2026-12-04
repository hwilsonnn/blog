import assert from "node:assert/strict"
import { test } from "node:test"
import { click, setupSpa, deploymentBases } from "./spa-harness.mjs"

for (const base of deploymentBases) {
  test(`stale responses and missing routes at ${base || "root"}`, async (t) => {
    const { window, document, settled, fetchFile, jsErrors } = await setupSpa(t, base)
    const link = document.createElement("a")
    document.body.append(link)

    let release
    window.fetch = (url) => url.endsWith("articles/url-pattern.html")
      ? new Promise((done) => {
          release = () => done(new Response('<section data-title="STALE"></section>'))
        })
      : fetchFile(url)

    link.href = `${base}/articles/url-pattern`
    click(window, link)
    link.href = `${base}/projects/`
    click(window, link)
    await settled("Projects — hwilson.dev")
    release()
    await new Promise((done) => setTimeout(done, 10))
    assert.equal(document.title, "Projects — hwilson.dev")

    link.href = `${base}/does-not-exist`
    click(window, link)
    await settled("404 — hwilson.dev")
    assert.match(document.querySelector("main").textContent, /Page Not Found/)
    assert.deepEqual(jsErrors, [])
  })
}
