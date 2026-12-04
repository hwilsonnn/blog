import { readFile } from "node:fs/promises"
import { runInNewContext } from "node:vm"
import { JSDOM, VirtualConsole } from "jsdom"
import { build } from "../scripts/build.mjs"
import { cleanupOutput, output, read, waitFor } from "./helpers.mjs"

export const origin = "https://example.test"
export const deploymentBases = ["", "/blog"]

export const click = (window, element, options = {}) => {
  const event = new window.MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    button: 0,
    ...options,
  })
  element.dispatchEvent(event)
  return event.defaultPrevented
}

export const staticHostRedirect = async (base, pathname, search = "", hash = "") => {
  const fallback = new JSDOM(await read("404.html"))
  let redirect
  runInNewContext(fallback.window.document.querySelector("script").textContent, {
    location: {
      pathname,
      search,
      hash,
      replace: (value) => { redirect = value },
    },
    encodeURIComponent,
  })
  fallback.window.close()
  return redirect
}

export async function setupSpa(t, base, initialPath = `${base}/`) {
  await cleanupOutput()
  t.after(cleanupOutput)

  const result = await build({ basePath: base, outputDirectory: output })
  const responses = new Map(await Promise.all(
    result.files.map(async (file) => [`${base}/${file}`, await read(file)]),
  ))
  const fetchFile = async (url) => {
    const path = new URL(url, origin).pathname
    return new Response(
      responses.get(path) ?? "Not found",
      { status: responses.has(path) ? 200 : 404 },
    )
  }

  const jsErrors = []
  const virtualConsole = new VirtualConsole()
  virtualConsole.on("jsdomError", (error) => {
    if (!error.message.includes("navigation")) jsErrors.push(error)
  })
  const dom = new JSDOM(await read("index.html"), {
    url: origin + initialPath,
    runScripts: "outside-only",
    pretendToBeVisual: true,
    virtualConsole,
  })
  t.after(() => dom.window.close())

  const { window } = dom
  const document = window.document
  const calls = []
  window.scrollTo = () => {}
  window.HTMLElement.prototype.scrollIntoView = function () {
    window.lastAnchor = this.id
  }
  window.fetch = (url) => {
    calls.push(url)
    return fetchFile(url)
  }
  window.eval(await readFile(output + "/router.js", "utf8"))

  const settled = (title) => waitFor(() =>
    document.title === title &&
    !document.querySelector("main").hasAttribute("aria-busy"),
  )

  return { window, document, dom, fetchFile, calls, jsErrors, settled, result }
}
