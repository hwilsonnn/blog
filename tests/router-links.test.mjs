import assert from "node:assert/strict"
import { test } from "node:test"
import { click, setupSpa, deploymentBases } from "./spa-harness.mjs"

for (const base of deploymentBases) {
  test(`native links and about navigation at ${base || "root"}`, async (t) => {
    const { window, document, settled } = await setupSpa(t, base)

    const link = document.createElement("a")
    document.body.append(link)
    for (const [href, attributes, options] of [
      ["mailto:test@example.com", {}, {}],
      ["https://example.com", {}, {}],
      [`${base}/articles/`, {}, { ctrlKey: true }],
      [`${base}/articles/`, { target: "_blank" }, {}],
      [`${base}/assets/home.gif`, {}, {}],
      [`${base}/articles/`, { download: "" }, {}],
      ...(base ? [["/another-app/", {}, {}]] : []),
    ]) {
      link.removeAttribute("target")
      link.removeAttribute("download")
      link.href = href
      for (const [key, value] of Object.entries(attributes)) link.setAttribute(key, value)
      const before = window.location.href
      assert.equal(click(window, link, options), false, href)
      assert.equal(window.location.href, before)
    }

    link.removeAttribute("download")
    link.href = `${base}/about/`
    assert.ok(click(window, link))
    await settled("About Me — hwilson.dev")
    assert.match(document.querySelector(".article-body").textContent, /Career Journey/)
  })
}
