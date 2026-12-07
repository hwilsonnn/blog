import assert from "node:assert/strict"
import { readFile, rm } from "node:fs/promises"
import { resolve } from "node:path"
import { root as projectRoot } from "../scripts/build.mjs"

export const root = projectRoot
export const output = resolve(projectRoot, ".test-output")

export const read = (file, encoding = "utf8") => {
  return readFile(resolve(output, file), encoding)
}

export const fixture =
  '---\ntitle: "Example"\nstatus: "published"\ndate: "2026-11-09"\ntags: ["notes"]\nexcerpt: "A summary"\n---\n\n## Content\n\nHello'

// Wait for async completion with retry - use assert.fail per guide
export const waitFor = async (predicate) => {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (predicate()) return
    await new Promise((done) => setTimeout(done, 5))
  }
  assert.fail("Timed out waiting for route")
}

export const cleanupOutput = () => rm(output, { recursive: true, force: true })
