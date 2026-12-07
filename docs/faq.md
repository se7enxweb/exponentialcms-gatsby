# FAQ

**What this is.** Short answers about `@exponentialcms/gatsby`. **When to use it.** Before opening an issue.

Quick example: *How do I source two sections?* Two entries:

```js
module.exports = {
  plugins: [
    { resolve: '@exponentialcms/gatsby', options: { url: 'https://www.example.com', parentId: 89, selection: 'name', typeName: 'CmsArticle' } },
    { resolve: '@exponentialcms/gatsby', options: { url: 'https://www.example.com', parentId: 120, selection: 'name', typeName: 'CmsHandbook' } },
  ],
};
```

**Does the plugin import Gatsby?** No. It types Gatsby's objects structurally; `gatsby` is an optional peer.

**Is the parent node itself sourced?** No, only content below it.

**Why one node per location, not per content?** A content can be placed in several locations with different URL
aliases; pages are per location. `contentId` is the same on all of them.

**Can I source drafts?** No. The walk reads published content. For previews use request-time code with the client.

**Does it support Gatsby's image CDN or `gatsby-plugin-image`?** Not by itself. Select image variations
(`image { alt variations(aliases: [...]) { alias url width height } }`) and render them with `ExpImage` of
`@exponentialcms/gatsby/react` (size, `srcset`, `sizes`, lazy loading).

**How do I get rich text?** Select `body { xml }` and render it with `RichText` of `@exponentialcms/gatsby/react`
(React elements, no HTML string). `body { html }` is the server's HTML of editors' content; inserting it with
`dangerouslySetInnerHTML` trusts every editor, so prefer `RichText`.

**Will removed content disappear?** Yes: it is neither created nor touched in the next successful build, and Gatsby
deletes its node.

**What happens when the CMS is down during a build?** The build fails and keeps the last nodes; nothing is deleted
([failed-walks.md](failed-walks.md)).

**Can the build be faster?** Larger `pageSize` (up to the complexity limit), a smaller selection, `incremental`
builds, DSG for rare pages ([performance.md](performance.md)).

**Does it work with Gatsby Cloud / Netlify?** Yes: it runs in any Gatsby 5 build. Keep `.cache/` between builds for
incremental builds.

**Which Exponential versions?** 6.0 and later with the GraphQL API on.

**Is it free?** MIT, GNU LGPL v2.1 or later, or GNU GPL v2.0 or later, at your choice (see [LICENSING.md](../LICENSING.md)).
