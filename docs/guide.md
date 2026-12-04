# Guide: the plugin on one page

**What this is.** `@exponentialcms/gatsby` in one tour: setup, the selection, types, pages, failures, incremental
builds, rebuilds. Each section links to its deep dive. **When to use it.** A first read, or a refresher.

Quick example:

```js
// gatsby-config.js
module.exports = {
  plugins: [{
    resolve: '@exponentialcms/gatsby',
    options: { url: 'https://www.example.com', siteaccess: 'site', parentId: 89, depth: 3, classes: ['ng_article'],
               selection: 'name ... on ng_article { title intro { xml } }' },
  }],
};
```

## Setup

The package root is the plugin: Gatsby loads its `gatsby-node.js` (CommonJS), which re-exports the build. `import`
resolves to the ESM build for code of your own. See [installation.md](installation.md).

## The client

Give `url` (and `siteaccess`): the plugin makes an anonymous client. For content the anonymous user may not read, add
`apiKeyEnv: 'EXPONENTIAL_API_KEY'`, the **name** of the variable holding a key with `graphql:read`. Never `apiKey`:
plugin options are readable by page queries (`allSitePlugin { nodes { pluginOptions } }`). For retries, middleware or
another fetch, pass `client` instead of `url`. See [authentication.md](authentication.md).

## The selection

GraphQL fields of each content; class fields in inline fragments:

```js
const selection = `
  name
  ... on ng_article { title intro { xml } body { xml } image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } } }
`;
```

`remoteId`, `modified`, `location { id }` and `urlAlias` are always read; `id` becomes `contentId`, the location id
`locationId`. Gatsby's names (`parent`, `children`, `internal`, `fields`) and the plugin's (`contentId`,
`locationId`) must be aliased. See [node-model.md](node-model.md).

## Node ids

`createNodeId` of the type, the site, the siteaccess, the language and the location id: a content with two locations
gives two nodes, and entries for other siteaccesses or languages never replace each other's nodes. Entries of the same
type, siteaccess and language whose subtrees overlap do share nodes: give them their own `typeName`.

## Types

The base fields are declared, the selection's fields inferred. Declare fields an empty site must still know
([node-model.md](node-model.md#declared-and-inferred-types)).

## Pages

`createPages` reads `allExponentialContent { nodes { id urlAlias } }` and creates a page per safe alias; templates
query `exponentialContent(id: { eq: $id })`. Rich text: `body { xml }` with `@exponentialcms/react`'s `RichText`. See
[pages.md](pages.md).

## Failed walks

A walk that does not reach the end (or is aborted through `signal`), and a selection with a reserved field name,
create nothing, keep this entry's nodes of the last build and fail the build (`panicOnBuild`); `gatsby develop` keeps
serving the old nodes. See [failed-walks.md](failed-walks.md).

## Incremental builds

Digests in Gatsby's cache: unchanged nodes are touched, changed ones created again, removed ones deleted by Gatsby.
The walk still reads everything. `gatsby clean` starts from scratch. See [incremental-builds.md](incremental-builds.md).

## Rebuilds

Point the CMS's webhook at a small receiver that verifies the signature with `createWebhookReceiver()` of the client
and calls your host's build hook. See [rebuilds-with-webhooks.md](rebuilds-with-webhooks.md).

## Troubleshooting

- `Cannot query field "body" on type "Content"`: put class fields into an inline fragment.
- "reserves; use a GraphQL alias": rename the field in the selection.
- "could not be read completely": the reason is at the end of the message.
- "node ... cannot be read": the parent id is wrong for the siteaccess, or the build's user may not read it.

More: [troubleshooting.md](troubleshooting.md).
