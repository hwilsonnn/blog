import assert from "node:assert/strict"
import { test } from "node:test"
import { parseContent, normalizeBase } from "../scripts/build.mjs"
import { fixture } from "./helpers.mjs"

const FIXTURE_PATH = "post.md"

// Valid fixture parsing
test("parseContent - valid fixture", () => {
  const { title } = parseContent(fixture, FIXTURE_PATH, false, true)
  assert.equal(title, "Example")
})

// Invalid metadata mutations
test("invalid metadata fails with a useful filename and field", () => {
  assert.throws(() => parseContent(fixture.replace('status: "published"\n', ""), FIXTURE_PATH, false, true), /post\.md: status/)
  for (const status of ['"draft"', '"PUBLISHED"', "42"]) {
    const invalidStatus = fixture.replace('status: "published"', `status: ${status}`)
    assert.throws(() => parseContent(invalidStatus, FIXTURE_PATH, false, true), /post\.md: status/)
  }

  // Title validation
  const invalidTitle = fixture.replace('title: "Example"', 'title: ""')
  assert.throws(() => parseContent(invalidTitle, FIXTURE_PATH), /post\.md: title/)

  // Date validation (2026-02-30 is invalid)
  const invalidDate = fixture.replace("2026-11-09", "2026-02-30")
  assert.throws(() => parseContent(invalidDate, FIXTURE_PATH), /post\.md: date/)

  // Tags validation (must be array)
  const invalidTags = fixture.replace('["notes"]', '"notes"')
  assert.throws(() => parseContent(invalidTags, FIXTURE_PATH), /post\.md: tags/)

  // Demo field validation (JavaScript inline, not YAML)
  const invalidDemo = fixture.replace("excerpt:", 'demo: "javascript:alert(1)"\nexcerpt:')
  assert.throws(() => parseContent(invalidDemo, FIXTURE_PATH), /post\.md: demo/)

  // GIF validation (multiple invalid GIF formats)
  for (const gif of ["'../outside.gif'", '"photo.png"', '42', '""']) {
    const invalidGif = fixture.replace("excerpt:", `gif: ${gif}\nexcerpt:`)
    assert.throws(() => parseContent(invalidGif, FIXTURE_PATH), /post\.md: gif/)
  }

  // JS validation (YAML should be used)
  const invalidJs = "---js\nthrow new Error('never execute')\n---\nbody"
  assert.throws(() => parseContent(invalidJs, FIXTURE_PATH), /expected YAML/)
})

// normalizeBase validation
test("normalizeBase validation", () => {
  // Valid base path
  assert.equal(normalizeBase("/blog/"), "/blog")

  // Invalid base paths (no leading slash, double slash, path traversal)
  for (const base of ["blog", "//host", "/../site", '/blog"']) {
    assert.throws(() => normalizeBase(base))
  }
})
