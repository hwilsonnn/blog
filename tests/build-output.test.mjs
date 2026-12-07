import assert from "node:assert/strict"
import { readdir, stat, readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { test } from "node:test"
import { JSDOM } from "jsdom"
import { build } from "../scripts/build.mjs"
import { cleanupOutput, output, read, root } from "./helpers.mjs"

const contentCount = async (directory) => {
  const files = (await readdir(resolve(root, directory))).filter((file) => file.endsWith(".md"))

  if (directory === "content/blogs") {
    const results = await Promise.all(
      files.map(async (file) =>
        (await readFile(resolve(root, directory, file), "utf8")).includes('status: "published"')
    ))
    return results.filter(Boolean).length
  }

  return files.length
}

const blogCount = await contentCount("content/blogs")
const projectCount = await contentCount("content/projects")

for (const base of ["", "/blog"]) {
  test(`build output at ${base || "root"}`, async (t) => {
    await cleanupOutput()
    t.after(cleanupOutput)

    const result = await build({ basePath: base, outputDirectory: output })
    assert.equal(result.files.length, blogCount + projectCount + 6)

    const listing = new JSDOM(await read("routes/articles/index.html"))
    t.after(() => listing.window.close())
    assert.equal(listing.window.document.querySelectorAll("article").length, blogCount)
    assert.match(listing.window.document.querySelector("article a").href, /static-spa$/)
    assert.equal(listing.window.document.querySelector("article img").getAttribute("src"), "./assets/science.gif")

    const projects = new JSDOM(await read("routes/projects/index.html"))
    t.after(() => projects.window.close())
    const editorCard = projects.window.document.querySelector('a[href="./projects/md-editor"]').closest("article")
    assert.equal(editorCard.querySelector("img").getAttribute("src"), "./assets/writing.gif")
    assert.equal(projects.window.document.querySelector("article").querySelector("img").getAttribute("src"), "./assets/fish.gif")

    assert.match(await read("routes/articles/conflict-free-replicated-data-types.html"), /<table>/)
    assert.match(await read("routes/articles/url-pattern.html"), /<pre><code class="language-javascript">/)
    assert.match(await read("routes/articles/frontend-unit-testing-vue.html"), /&lt;dialog/)
    assert.match(await read("routes/articles/web-assembly.html"), /id="intro"/)
    assert.doesNotMatch(await read("routes/projects/uwuify-extension.html"), /Live demo/)

    for (const file of result.files) {
      const html = await read(file)
      assert.doesNotMatch(html, /\{\{base\}\}/)
      if (file.startsWith("routes/")) assert.doesNotMatch(html, /<script\b|<style\b|<!doctype/i)

      const dom = new JSDOM(html)
      t.after(() => dom.window.close())
      for (const element of dom.window.document.querySelectorAll("[href], [src]")) {
        const value = element.getAttribute("href") || element.getAttribute("src")
        if (!value.startsWith("/") || value.startsWith("//")) continue
        assert.ok(value.startsWith(base + "/"), `${file}: ${value}`)
        const path = value.slice(base.length).replace(/\/$/, "") || "/"
        const known = { "/": "index.html", "/articles": "routes/articles/index.html", "/projects": "routes/projects/index.html", "/about": "routes/about.html" }
        const target = known[path] || (/\.[^/]+$/.test(path) ? path.slice(1) : `routes${path}.html`)
        assert.ok((await stat(resolve(output, target))).isFile(), `${file}: missing ${target}`)
      }
    }

    assert.deepEqual((await readdir(output)).filter((file) => file.endsWith(".js")), ["analytics.js", "router.js"])
  })
}
