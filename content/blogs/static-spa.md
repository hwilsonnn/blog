---
title: "Static Single Page Application (SPA)"
status: "published"
gif: "science.gif"
date: "2026-12-03"
tags: ["javascript", "frontend", "opinion"]
excerpt: "Why would I build a static Single Page Application (SPA)"
---

The site you are reading this on is something I would label a "Static SPA", in that it only supports one route and the perceived routing is all handled by javascript. However, unlike a conventional SPA the contents are all build-generated html documents that get fetched at runtime.

Setups like this in itself isn't really a new concept, and things like Remix or Next.js with their support for component-level routing are evidence of this (especially through the support of Server Side Components). These existing use cases however come from massive meta-frameworks and aren't suited for sites or applications which need to exist as micro-frontend apps or have other restrictions requiring a SPA (i.e., hosting).

### How did this come about?

In a world of AI I am continually wrestling with the decision to use frameworks like React for frontend development. Surely if development is now so easy and thousands of lines can be changed in an instant why would we want to use tools which need to be maintained, may hinder performance, encourage non-native experiences, and are increasingly becoming vulnerable to supply-chain attacks?

Well, it's because they provide fantastic development experience, hoards of knowledge exists (great for AI), and they encourage opinionated paradigms for the development and maintenance of large codebases.

But what if you have a simple CRUD application, one that may be mounted in an iframe in a larger microfrontend architecture? Or maybe you just need a simple application that doesn't really support multi-page routing? I was working on an existing React SPA that met these constraints, that is how this idea came about.

### Meeting the constraints

In it's most basic form a Single Page Application can be a single HTML file, though it is more common to see build outputs with a single HTML, Javascript, and CSS file. This doesn't really prove to be a maintainable solution when the goal is a multi-page view which may contain different data per page like different forms. As such it needs to be the case that we build a solution which supports multiple HTML files that all get connected at build time or run time.

For instance, let's say we have an app with two views:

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

As mentioned this can be contained within one large html file, but what if have multiple files like the following:

```
dist/
|-- index.html
|-- index.css
|-- page1.html
`-- page2.html
```

If `index.html` contains a little javascript method to fetch and inject `page1.html` as a child element on load then that is one whole page rendered using two HTML files. If we then change to "page 2" then we can use the same script to fetch and replace the page's content with that `page2.html`.

The paradigms for handling route changes and replacing the page content can be broadly applied with little configuration, as such we can easily scale out such an application just by adding static content that is either in a HTML format, or gets parsed into HTML at build time (such as through a markdown->html conversion).

### What this setup allows

In my implementation of a static Single Page Application I have a very lightweight javascript router that needs to get deployed and consumed by `index.html`. All the other deployed files are HTML documents that represent the routes or content that I want supported by my site through the router (other assets like gifs also get deployed). This means as long as some tooling exists to generate HTML files which meet the configurations and conventions expected by the routing logic, the source material can be written in whatever format desired. In my case all of the source content for this site is written in markdown files. For content creation and AI readability this is more favourable than raw HTML documents.

Fundamentally the setup of a static Single Page Application allows for a multi-page development experience all within the confines of a Single Page Application. This setup means in hosting cases like on certain CloudFront configurations or the free tier of GitHub pages (which is what this site uses) subroutes are supported, whereas they commonly don't work without some [hacky workarounds](https://stackoverflow.com/a/71985764). From an end-user perspective this is the biggest win in my opinion.

### Caveats

In order to maintain a native-like experience we are forced to have some workarounds. For example, despite using anchor elements for routing to provide a native-feeling experience the anchor behaviour needs to be overwritten. This is because when an anchor is clicked the user leaves the given page and is taken to a new route. For Single Page Applications (if subroutes are supported by the server) this means re-initialising the entire application from the ground up and determining what to render based on the path; this is inefficient and provides a bad user experience.

For typical Single Page Applications links are usually internally managed by the framework or library of choice (like the `useNavigation` hook from `react-router`). In my implementation of this static Single Page Application I just override the functionality to prevent the default anchor behaviour and instead fetch and inject the requested html resource instead.

In my view static Single Page Applications only really support simple applications. As behaviour, functionality, and need for non-native reactive UI features become necessary it may be easier to turn a framework, especially within a team setting. Despite this concept being prototyped against an existing application it wasn't suitable for the scale and feature set required, so it instead became a hobby project.

### Resources

You can find the implementation of a static Single Page Application (i.e., this site) [here](https://github.com/hwilsonnn/blog).
