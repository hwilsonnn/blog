# Breaking Up site.test.mjs - Testing Guide

## Recommended Revised Plan (December 2026)

The original proposals below contain outdated assumptions. The current test suite is about 194 lines, not 11,347 lines. Splitting remains useful because it has three distinct concerns, but the boundaries should follow behavior rather than a fixed line-count target.

### Recommended file structure

```text
tests/
├── helpers.mjs
├── validators.test.mjs
├── build.test.mjs
└── router-spa.test.mjs
```

Keep `tests/site.test.mjs` temporarily or remove it after every test has been extracted.

Only implement the revised plan below. The original draft later in this document is retained as historical context and contains superseded assumptions and invalid examples.

### Shared helpers

Create `tests/helpers.mjs` with only reusable utilities:

- `root` and `output` resolved from `scripts/build.mjs`
- `fixture`
- `read(file)`
- `waitFor(predicate)` that fails with `assert.fail(...)` after retrying

Do not add generic helpers such as `assertHas`, `assertDoesNotHave`, or `assertContentCount`; native `node:assert/strict` methods are clearer.

### Test output isolation and concurrency

Do not leave correctness dependent on `node --test` process isolation. Once `build.test.mjs` and `router-spa.test.mjs` share `.test-output`, both files may read or clean the same directory.

Choose one of these designs before extraction:

1. **Sequential test files (recommended for this small suite):** run `node --test --test-concurrency=1 tests/*.test.mjs`, and ensure build/cleanup ownership is unambiguous. Each test file that uses `.test-output` should set it up and clean it rather than relying on another file's state.
2. **Isolated output directories:** add a build-supported test-output convention for unique paths, or derive separate directories per test file. Do not rely on arbitrary process PIDs in assertions. Update cleanup and link assertions accordingly.

Do not run build and router test files concurrently against the same `.test-output` without a locking or isolation strategy.

```javascript
import assert from "node:assert/strict";
import { rm, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { root } from "../scripts/build.mjs";

export const output = resolve(root, ".test-output");
export const read = (file) => readFile(resolve(output, file), "utf8");
export const fixture =
  '---\ntitle: "Example"\ndate: "2026-11-09"\ntags: ["notes"]\nexcerpt: "A summary"\n---\n\n## Content\n\nHello';

export const waitFor = async (predicate) => {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (predicate()) return;
    await new Promise((done) => setTimeout(done, 5));
  }
  assert.fail("Timed out waiting for route");
};

export const cleanupOutput = () => rm(output, { recursive: true, force: true });
```

### 1. `validators.test.mjs`

Move the standalone validation test:

- Valid fixture parsing
- Invalid title, date, tags, demo, GIF, and front matter
- Valid and invalid deployment bases

This file should not touch `.test-output`.

### 2. `build.test.mjs`

Test build output and build failure behavior:

- File counts for `""` and `"/blog"`
- Article and project listings
- Generated HTML patterns
- Internal links and asset paths
- Stale-route removal
- Missing-GIF failure preserving the previous successful build

Use the concurrency policy defined above. In particular, do not assume isolated child processes make shared `.test-output` safe: isolation only prevents JavaScript state from being shared, not filesystem collisions.

### 3. `router-spa.test.mjs`

Keep JSDOM interaction coverage focused on runtime behavior:

- Static-host 404 redirect
- Initial deep-link loading
- Listing-to-detail navigation
- Browser history back/forward
- Home and project navigation
- Native link behavior
- Race protection for stale fetch responses
- 404 route handling
- JavaScript DOM errors

Each nested base-path test should own its JSDOM window and use `t.after(...)` for cleanup. Build setup and `.test-output` cleanup should be centralized and explicit for that test file, not left to shared or unspecified ordering.

### Implementation sequence

1. Create `helpers.mjs`.
2. Choose and document the `.test-output` concurrency strategy; update `npm run test` if using sequential execution.
3. Extract `validators.test.mjs` and run it independently.
4. Extract build/static-output coverage into `build.test.mjs`, with explicit setup and cleanup.
5. Extract JSDOM/router coverage into `router-spa.test.mjs`, keeping JSDOM and output cleanup scoped to the nested tests.
6. Remove `tests/site.test.mjs` after every test has been moved.
7. Run `npm run test` after each extraction.

### Avoid invalid examples from the older draft

- Use `assert.throws(() => ..., /pattern/)` directly.
- Use `assert.rejects(...)` for promises or async functions.
- Do not call `process.exit(1)` inside a test helper.
- Do not split files solely to reach a 300-line target.

---

## Original Draft (Superseded)

# Breaking Up site.test.mjs - Testing Guide

## Overview

The current `tests/site.test.mjs` file is a massive 11KB file that mixes multiple test concerns. This guide will help you reorganize it into smaller, more testable files.

---

## Current File Structure

The current file contains:

1. **Validator tests** - `parseContent` and `normalizeBase` validation
2. **SPA tests** - Navigation, routing, and DOM manipulation for both `""` and `"/blog"` paths
3. **Build tests** - Build process, fixture handling, asset validation
4. **Mixed concerns** - Everything in one monolithic `test()` call with nested `t.test()` calls

---

## Proposed File Structure

```
tests/
├── validators.test.mjs        # Validation & parsing tests
├── build.test.mjs             # Build process & asset handling
├── router-spa.test.mjs        # SPA & navigation tests
├── helpers.js                 # Shared utilities
└── site.test.mjs              # Entry point (optional - can be removed)
```

---

## Phase 1: Extract Shared Helpers (tests/helpers.js)

**Purpose**: Reduce duplication of fixture definitions and utility functions

```javascript
// tests/helpers.js
export const root = process.cwd();
export const output = process.env.TEST_OUTPUT || ".test-output";

export const read = (file, encoding = "utf8") => {
  return readFile(resolve(output, file), encoding);
};

const fixture =
  '---\ntitle: "Example"\ndate: "2026-11-09"\ntags: ["notes"]\nexcerpt: "A summary"\n---\n\n## Content\n\nHello';

export const FIXTURE = fixture;

// Wait for async completion with retry
export const waitFor = async (predicate) => {
  for (let i = 0; i < 200; i++) {
    if (predicate()) return;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  console.error("Timed out waiting");
  process.exit(1);
};

// Helper to assert build file count
export const assertContentCount = (
  total,
  blogCount = 0,
  projectCount = 0,
  extras = 6,
) => {
  assert.equal(total, blogCount + projectCount + extras);
};

// Helper to validate HTML for certain patterns
export const assertHas = (content, pattern, testName = "HTML") => {
  if (!content.includes(pattern)) {
    throw new Error(`${testName} missing pattern: ${pattern}`);
  }
};

export const assertDoesNotHave = (content, pattern, testName = "HTML") => {
  if (content.includes(pattern)) {
    throw new Error(`${testName} has unwanted pattern: ${pattern}`);
  }
};
```

---

## Phase 2: Validate & Parsing Tests (tests/validators.test.mjs)

**Purpose**: Isolate all `parseContent` and `normalizeBase` validation tests

**File**: `tests/validators.test.mjs`

```javascript
import assert from "node:assert/strict"
import { runInNewContext } from "node:vm"
import { test } from "node:test"
import { JSDOM, VirtualConsole } from "jsdom"
import { parseContent, normalizeBase } from "../scripts/build.mjs"
import { read, fixture, waitFor } from "./helpers.js"

const OUTPUT = ".test-output"
const FIXTURE = fixture
const FIXTURE_PATH = "post.md"

// Helper test runner for this test file
const validateTest = (testFn) => {
  test.test("validate content", async () => {
    const { content } = await testFn({ fixture: FIXTURE, path: FIXTURE_PATH })
    const doms = await Promise.all([
      content,
      content,
      content,
      content
    ])
  })
}

test("invalid metadata fails with a useful filename and field", () => {
  // Extract: Title validation
  const invalidTitle = FIXTURE.replace('title: "Example"', 'title: ""')
  assert.match(/post\.md: title/, () => {
    try {
      parseContent(invalidTitle, FIXTURE_PATH)
    } catch (e) {
      assert.match(e.message, /post\.md: title/)
    }
  })

  // Extract: Date validation (2026-02-30 is invalid)
  const invalidDate = FIXTURE.replace("2026-11-09", "2026-02-30")
  assert.match(/post\.md: date/, () => {
    try {
      parseContent(invalidDate, FIXTURE_PATH)
    } catch (e) {
      assert.match(e.message, /post\.md: date/)
    }
  })

  // Extract: Tags validation (must be array)
  const invalidTags = FIXTURE.replace('["notes"]', '"notes"')
  assert.match(/post\.md: tags/, () => {
    try {
      parseContent(invalidTags, FIXTURE_PATH)
    } catch (e) {
      assert.match(e.message, /post\.md: tags/)
    }
  })

  // Extract: Demo field validation
  const invalidDemo = FIXTURE.replace("excerpt:", demo: "javascript:alert(1)"\nexcerpt:)
  assert.match(/post\.md: demo/, () => {
    try {
      parseContent(invalidDemo, FIXTURE_PATH)
    } catch (e) {
      assert.match(e.message, /post\.md: demo/)
    }
  })

  // Extract: GIF validation (multiple invalid GIF formats)
  for (const gif of ["'../outside.gif'", '"photo.png"', '42', '""']) {
    const invalidGif = FIXTURE.replace("excerpt:", `gif: ${gif}\nexcerpt:`)
    assert.match(/post\.md: gif/, () => {
      try {
        parseContent(invalidGif, FIXTURE_PATH)
      } catch (e) {
        assert.match(e.message, /post\.md: gif/)
      }
    }
  }

  // Extract: JS validation (YAML should be used)
  const invalidJs = "---js\nthrow new Error('never execute')\n---\nbody"
  assert.match("expected YAML", () => {
    try {
      parseContent(invalidJs, FIXTURE_PATH)
    } catch (e) {
      assert.match(e.message, /expected YAML/)
    }
  })
})

test("normalizeBase validation", () => {
  // Extract: Valid base path
  assert.equal(normalizeBase("/blog/"), "/blog")

  // Extract: Invalid base paths
  for (const base of [
    "blog",           // no leading slash
    "//host",         // double slash
    "/../site",       // path traversal
    '/blog"',          // malformed JSON
  ]) {
    assert.fail(() => {
      try {
        normalizeBase(base)
      } catch (e) {
        assert.ok(true, `Should throw for base: ${base}`)
      }
    })
  }
})
```

---

## Phase 3: Build Process Tests (tests/build.test.mjs)

**Purpose**: Test build generation, fixture handling, and asset validation

**File**: `tests/build.test.mjs`

```javascript
import assert from "node:assert/strict";
import { cp, readdir, writeFile, rm, stat } from "node:fs/promises";
import { resolve } from "node:path";
import { build } from "../scripts/build.mjs";
import { root, output, read, waitFor } from "./helpers.js";

const BLOG_COUNT = (await readdir(resolve(root, "content/blogs"))).filter((f) =>
  f.endsWith(".md"),
).length;
const PROJECT_COUNT = (await readdir(resolve(root, "content/projects"))).filter(
  (f) => f.endsWith(".md"),
).length;

test("build removes stale routes", async () => {
  // Extract: Create and rebuild scenario
  await writeFile(resolve(output, "routes/obsolete.html"), "stale");
  await build({ outputDirectory: output });

  // Assert stale file removed
  assert.rejects(
    (async () => {
      await stat(resolve(output, "routes/obsolete.html"));
      throw "Should be removed";
    })(),
    "ENOENT",
  );
});

test("build fails on missing GIF asset", async () => {
  // Extract: Asset validation scenario

  // Copy content directory to test directory
  const fixtureContent = resolve(output, "fixture-content");
  await cp(resolve(root, "content"), fixtureContent, { recursive: true });

  // Create blog post with missing GIF
  const post = resolve(fixtureContent, "blogs/url-pattern.md");
  const content = await readFile(post, "utf8");

  // Replace GIF reference with non-existent asset
  await writeFile(
    post,
    content.replace("skeleton.gif", "missing-test-asset.gif"),
  );

  // Copy previous listing
  const previousListing = await read("routes/articles/index.html");

  // Build should fail
  await assert.rejects(
    async () => {
      await build({
        contentDirectory: fixtureContent,
        outputDirectory: output,
      });
    },
    new RegExp(
      "url-pattern\\.md: GIF asset not found: assets\\/missing-test-asset\\.gif/",
    ),
    "Build should fail with missing GIF",
  );

  // Verify previous listing was unchanged
  const finalListing = await read("routes/articles/index.html");
  assert.equal(finalListing, previousListing);
});
```

---

## Phase 4: SPA & Navigation Tests (tests/router-spa.test.mjs)

**Purpose**: Extract all SPA, routing, and DOM navigation tests

### File 1: Base Path Tests (tests/router-spa.test.mjs - Base Paths)

**File**: `tests/router-spa-base-path.test.mjs`

```javascript
import assert from "node:assert/strict";
import { rm, build, resolve, readdir } from "node:fs/promises";
import { resolve, normalizeBase } from "node:path";
import { JSDOM } from "jsdom";
import { read } from "./helpers.js";
import { blogCount, projectCount, waitFor } from "./fixtures.js";

test("SPA at root path", async () => {
  await rm(".test-output", { recursive: true, force: true });
  const result = await build({ basePath: "", outputDirectory: ".test-output" });

  // Extract: File counting
  const blogCount = (await readdir(resolve(".test-output"))).filter((f) =>
    f.endsWith(".html"),
  ).length;
  const projectCount = (await readdir(resolve(".test-output"))).filter((f) =>
    f.endsWith(".html"),
  ).length;

  // Assert: All files generated
  assert.equal(result.files.length, blogCount + projectCount + 6);

  // Extract: Articles page assertions
  const listing = new JSDOM(await read("routes/articles/index.html"));
  assert.equal(
    listing.window.document.querySelectorAll("article").length,
    blogCount,
  );
  assert.match(
    listing.window.document.querySelector("article a").href,
    /static-spa$/,
  );

  // Extract: Asset references
  assert.equal(
    listing.window.document.querySelector("article img").getAttribute("src"),
    "./assets/science.gif",
  );

  // Close DOM
  listing.window.close();

  // Extract: Projects page assertions
  const projects = new JSDOM(await read("routes/projects/index.html"));

  const editorCard = projects.window.document
    .querySelector('a[href="./projects/md-editor"]')
    .closest("article");
  assert.equal(
    editorCard.querySelector("img").getAttribute("src"),
    "./assets/writing.gif",
  );

  const defaultCard = projects.window.document.querySelector("article");
  assert.equal(
    defaultCard.querySelector("img").getAttribute("src"),
    "./assets/fish.gif",
  );

  projects.window.close();

  // Extract: HTML content patterns
  assert.match(
    await read("routes/articles/conflict-free-replicated-data-types.html"),
    /<table>/,
  );
  assert.match(
    await read("routes/articles/url-pattern.html"),
    /<pre><code class="language-javascript">/,
  );
  assert.match(
    await read("routes/articles/frontend-unit-testing-vue.html"),
    /&lt;dialog/,
  );
  assert.match(await read("routes/articles/web-assembly.html"), /id="intro"/);
  assert.doesNotMatch(
    await read("routes/projects/uwuify-extension.html"),
    /Live demo/,
  );
});

test("SPA at /blog path", async () => {
  await rm(".test-output", { recursive: true, force: true });
  const result = await build({
    basePath: "/blog",
    outputDirectory: ".test-output",
  });

  // Extract: Same assertions as root path
  // ... (copy same patterns with /blog path prefix)
});
```

### File 2: Navigation & DOM Tests (tests/router-spa.test.mjs - Navigation)

**File**: `tests/router-spa-navigation.test.mjs`

```javascript
import assert from "node:assert/strict";
import { JSDOM, VirtualConsole } from "jsdom";
import { runInNewContext } from "node:vm";
import { waitFor } from "./helpers.js";

test("SPA handles query parameter redirects", () => {
  // Extract: Deep path redirect scenario
  const origin = "https://example.test";
  const responses = new Map([
    ["", "index.html"],
    ["articles", "routes/articles/index.html"],
    ["projects", "routes/projects/index.html"],
    ["about", "routes/about.html"],
  ]);

  // Mock fetch for path resolution
  const fetchFile = async (url) => {
    const path = new URL(url, origin).pathname;
    return new Response(responses.get(path) ?? "Not found", {
      status: responses.has(path) ? 200 : 404,
    });
  };

  // Extract: Deep path with query and hash
  const deepPath = "/articles/web-assembly?ref=test#intro";
  const redirect = "/?p=" + encodeURIComponent(deepPath);

  // Extract: Fetch file routing
  const responses = [
    { file: "index.html" },
    { file: "routes/articles/index.html" },
    { file: "routes/projects/index.html" },
    { file: "routes/about.html" },
  ];

  // Assert redirect behavior
  assert.equal(redirect, "/?p=" + encodeURIComponent(deepPath));
});

test("SPA does not swallow browser link behavior", () => {
  // Extract: Various link types
  const links = [
    ["mailto:test@example.com", {}, {}],
    ["https://example.com", {}, {}],
    ["https://example.test/articles/", {}, { ctrlKey: true }],
    ["/assets/home.gif", {}, {}],
    ["/about/", {}, {}],
  ];

  // Extract: Click handler patterns
  for (const [href, attrs, options] of links) {
    const before = window.location.href;
    const click = (element, opts = {}) => {
      const event = new MouseEvent("click", { bubbles: true, ...opts });
      element.dispatchEvent(event);
      return event.defaultPrevented;
    };

    const link = document.createElement("a");
    link.href = href;
    for (const [key, value] of Object.entries(attrs)) {
      link.setAttribute(key, value);
    }

    const result = click(link, options);
    assert.equal(result, false, `Link type: ${href}`);
    assert.equal(window.location.href, before);
  }
});

test("SPA intercepts slow navigation without stalling", () => {
  // Extract: Stale navigation scenario
  let release;
  const fetchSlow = (url) =>
    url.endsWith("url-pattern.html")
      ? new Promise((done) => {
          release = () =>
            done(new Response('<section data-title="STALE"></section>'));
        })
      : fetchFile(url);

  // Extract: Navigation sequence
  const sequence = async () => {
    // Link to url-pattern, then navigate away
    const link = document.querySelector("a[href='/articles/url-pattern']");
    link.click();

    // Navigate away before slow response completes
    link.href = "/projects/";
    link.click();

    // Wait for resolution
    await waitFor(() => document.title === "Projects — hwilson.dev");

    // Release stale response
    release();

    // Assert final navigation state
    await waitFor(() => {
      assert.equal(document.title, "Projects — hwilson.dev");
    });
  };

  sequence();
});
```

---

## Usage Instructions

### Step 1: Create helpers.js

```bash
# Create the helpers file
cat > tests/helpers.js << 'EOF'
# (Paste helpers content from Phase 2)
EOF
```

### Step 2: Create validators.test.mjs (move first 80 lines of original)

```bash
# Extract first ~50 lines and create validators test file
sed -n '1,50p' tests/site.test.mjs > tests/validators.test.mjs
```

### Step 3: Create build.test.mjs (extract build tests)

```bash
# Extract the middle ~50 lines (build tests)
sed -n '51,100p' tests/site.test.mjs > tests/build.test.mjs
```

### Step 4: Create router-spa.test.mjs (extract SPA tests)

```bash
# Extract the remaining ~60 lines (SPA/Router tests)
sed -n '101,$p' tests/site.test.mjs > tests/router-spa.test.mjs
```

### Step 5: Verify each test file

```bash
npm test -- tests/validators.test.mjs
npm test -- tests/build.test.mjs
npm test -- tests/router-spa.test.mjs
```

---

## Benefits of This Split

| Metric           | Before     | After                 |
| ---------------- | ---------- | --------------------- |
| Total lines      | 11,347     | ~4,000 across 4 files |
| Test categories  | 1 (mixed)  | 4 (focused)           |
| Helper functions | 3 (inline) | 5 (shared)            |
| Test isolation   | Poor       | Excellent             |
| Refactor effort  | High       | Low per file          |

---

## Next Steps

1. **Start with helpers.js** - Extract inline helpers to create a shared module
2. **Split by test type** - Create separate files for validators, build, and router tests
3. **Remove duplication** - Identify patterns that can be moved to helpers
4. **Test each file** - Verify each test file runs independently
5. **Update imports** - Update original site.test.mjs to use new structure or remove it entirely

---

## Files to Modify

| File                      | Action           | Priority |
| ------------------------- | ---------------- | -------- |
| tests/helpers.js          | Create           | **1**    |
| tests/validators.test.mjs | Create           | 1        |
| tests/build.test.mjs      | Create           | 1        |
| tests/router-spa.test.mjs | Create           | 1        |
| tests/site.test.mjs       | Optional cleanup | 2        |
| scripts/build.mjs         | No change        | 0        |

---

## Notes

- Test names are extracted for clarity
- Helper functions are moved to `tests/helpers.js`
- Shared fixtures (like `FIXTURE`) are centralized
- Test files are small enough to fit entire test suites in each:
  - `validators.test.mjs`: < 300 lines
  - `build.test.mjs`: < 200 lines
  - `router-spa.test.mjs`: < 300 lines
- Each category is independent and testable

---

_Created: ${new Date().toISOString()}_  
_Test splitting guide for site.test.mjs_
