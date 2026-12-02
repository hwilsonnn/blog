---
title: "Personal Blog & Portfolio"
gif: "star.gif"
date: "2024-01-01"
tags: ["node.js", "markdown", "static-site"]
excerpt: "A static blog and professional portfolio showcasing my tech projects, career, and software development journey."
github: "https://github.com/hwilsonnn/blog"
demo: "https://hwilsonnn.github.io/blog"
---

This static site serves as both a technical blog and personal portfolio for sharing software development projects, career highlights, and insights into modern web technologies. Built for deployment to static hosts with minimal runtime overhead.

## Purpose

- 📚 Showcase technical projects and open-source contributions
- 🎓 Document software engineering practices and tooling decisions
- 💼 Highlight career progression through WiseTech and Trade Ledger
- 📖 Share insights on JavaScript, testing frameworks, and system architecture

## Key Components

### Blog Section
Regular posts covering:
- Browser JavaScript APIs and web performance
- Frontend testing with Vitest, Playwright, and Cypress
- Web accessibility and modern frontend patterns
- System architecture and database design patterns
- JavaScript history and development practices

### Projects Showcase
- **Markdown Editor**: A lightweight editor for quick note-taking
- **UwUify Browser Extension**: A playful Chrome extension for text transformation
- **Career Portfolio**: Demonstrating technical leadership and engineering excellence

### Technology Highlights

The blog demonstrates proficiency in:
- JavaScript (ES6+, TypeScript)
- Frontend frameworks (React.js, Vue.js, Next.js)
- Backend technologies (Python, .NET, GraphQL, Node.js)
- Cloud platforms (AWS)
- Testing (Vitest, Jest, Playwright, Cypress)
- Modern tooling (Vite, Storybook, i18n libraries)

## Tech Stack

This static site demonstrates proficiency in:

- **Build System**: Node.js with custom JavaScript-based build
- **Content**: Markdown-first (GitHub Flavored Markdown)
- **Routing**: Minimal custom router sent to browser (single file, ~4KB)
- **Styling**: Shared CSS with utility-first patterns
- **Deployment**: Static host compatible (GitHub Pages, Vercel, etc.)

## Build Process

- JavaScript generates HTML fragments at build time
- No React, parser, or framework runtime in the browser
- Content is Markdown-to-HTML conversion during build
- Zero JavaScript frameworks sent to client

**Node.js Build Steps:**
1. Validates content front-matter
2. Converts Markdown to HTML
3. Generates route templates in `dist/routes/`
4. Creates `404.html` for static host redirects
5. Outputs minimal JS and CSS

*This architecture demonstrates how to deliver functional, testable, and maintainable solutions with:
- Clean, maintainable build codebase
- Markdown-first content structure
- Static site compatibility
- Minimal external dependencies in the browser
- Fast page load time

## Use Case

This application illustrates how to maintain and publish content-heavy sites with:
- Clean, maintainable codebase
- Markdown-first content structure
- Static site compatibility
- Minimal external dependencies in the browser
- Fast page load and excellent user experience

---

*This site demonstrates the ability to deliver functional, testable, and maintainable solutions to production. All content is Markdown-driven for version control and portability.*
