---
title: "Static SPA"
gif: "science.gif"
date: "2026-12-03"
tags: ["javascript", "frontend", "opinion"]
excerpt: "Why would I build a static SPA"
---

## Static Single Page Application (SPA)

The site you are reading this on is something I would label a "Static SPA", in that it only supports one route and the perceived routing is all handled by javascript. However, unlike a conventional SPA the contents are all build-generated html documents that get fetched at runtime.

Setups like this in itself isn't really a new concept, and things like Remix or Next.js with their support for component-level routing are evidence of this (especially through the support of Server Side Components). These existing use cases however come from massive meta-frameworks and aren't suited for sites or applications which need to exist as micro-frontend apps or have other restrictions requiring a SPA.

### How did this come about?

In a world of AI I am continually wrestling with the decision to use frameworks like React for frontend development. Surely if development is now so easy and thousands of lines can be changed in an instant why would we want to use tools which need to be maintained, may hinder performance, encourage non-native experiences, and are increasingly becoming vulnerable to supply-chain attacks?

Well, its because they provide fantastic development experience, hoards of knowledge exists (great for AI), and they encourage opinionated paradigms for the development and maintenance of large codebases. 

But what if you have a simple CRUD application, one that may be mounted in an iframe in a larger microfrontend architecture? Or maybe you just need a simple application that doesn't really support multi-page routing. I was working on an existing React SPA that met these constraints, that is where this idea came about.

### Meeting the constraints

In it's most basic form a single page application can be a single HTML, Javascript, and CSS file (though technically this can all be contained within the HTML file). This doesn't really prove to be a maintainable solution when the goal is a multi-page view which may contain multiple forms. As such it needs to be the case that we build a solution which supports multiple html files that all get connected either at build time or run time. 

Lets say we have an app with two views:

<pre>
+--------+ +--------+
| PAGE 1 | | page 2 |
+---------+----------+-----------------------+
|                                            |
| Section A: Overview                        |
| Lorem ipsum dolor sit amet, consectetur    |
| adipiscing elit.                           |
|                                            |
| * Key point one                            |
| * Supporting detail here                   |
|                                            |
|                   1 / 2           [Next >] |
+--------------------------------------------+

</pre>