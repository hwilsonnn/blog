import assert from "node:assert/strict"
import { test } from "node:test"
import { build } from "../scripts/build.mjs"
import { cleanupOutput, output } from "./helpers.mjs"
import { staticHostRedirect, deploymentBases } from "./spa-harness.mjs"

for (const base of deploymentBases) {
  test(`static-host deep-link redirect at ${base || "root"}`, async (t) => {
    await cleanupOutput()
    t.after(cleanupOutput)
    await build({ basePath: base, outputDirectory: output })

    const deepPath = `${base}/articles/web-assembly?ref=test#intro`
    const redirect = await staticHostRedirect(
      base,
      `${base}/articles/web-assembly`,
      "?ref=test",
      "#intro",
    )
    assert.equal(redirect, `${base}/?p=${encodeURIComponent(deepPath)}`)
  })
}
