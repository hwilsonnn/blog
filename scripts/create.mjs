import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises"
import { dirname, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { parseArgs } from "node:util"

export const root = fileURLToPath(new URL("../", import.meta.url))

const generateNewArticleContents = (title) => `---
title: "${title}"
gif: "breakdance.gif"
date: "${new Date().toLocaleDateString('en-CA')}"
tags: []
status: "work-in-progress"
excerpt: ""
---

Lorem ipsum dolor sit amet, consectetur adipiscing elit. Etiam consequat scelerisque dolor convallis eleifend. Vivamus nec erat nisl. In pulvinar ligula vel placerat pretium. Ut malesuada vel arcu id pretium. In volutpat, diam luctus facilisis vestibulum, sem elit scelerisque sapien, tristique venenatis odio ante vel metus. Duis lacinia gravida ipsum in egestas. Nulla venenatis id quam consectetur cursus. In semper mi ac odio bibendum, et imperdiet justo mollis. Suspendisse mollis nulla nec felis laoreet consequat. 
`

const generateNewArticle = async (title) => {
    const fileContents = generateNewArticleContents(title)
    const fileName = `${title.toLowerCase().replaceAll(" ", "-")}.md`

    await writeFile(resolve(root, "content", "blogs", fileName), fileContents + "\n")

    return fileName
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const { values } = parseArgs({ options: { title: { type: "string", default: "new article" } } })

    const fileName = await generateNewArticle(values.title)
    console.log(`Created "${fileName}"`)
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
