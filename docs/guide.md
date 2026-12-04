# Guide: Exponential with Gatsby 5

## Setup

Add the plugin to `gatsby-config.js` (see the README). The package root is the plugin: Gatsby loads its
`gatsby-node.js`, which re-exports the CommonJS build. The package is CommonJS at its root for that reason; the ES
module build is in `dist/esm` and is what `import` resolves to.

### The client

Give `url` (and `siteaccess`) and the plugin makes an anonymous client. For protected content add
`apiKeyEnv: 'EXPONENTIAL_API_KEY'` (the name of the environment variable that holds a key with `graphql:read`). Do not
pass the key itself as `apiKey`: plugin options can be read by any page query through
`allSitePlugin { nodes { pluginOptions } }`. To use a client of your own (middleware,
retries, another fetch), pass `client` instead of `url`.

### The selection

The fields of each content, as GraphQL. Fields of a content class go into inline fragments:

```js
selection: `
  name
  ... on ng_article { title intro { xml } body { xml } image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } } }
`
```

`remoteId`, `modified`, `location { id }` and `urlAlias` are always read. The content id becomes `contentId` and the
location id `locationId`. The node id is `createNodeId` of the type name, the site, the siteaccess, the language and
the location id, so a content with two locations gives two nodes, and two plugin entries (another siteaccess, another
language) never replace each other's nodes. The incremental cache is kept per entry and parent node as well.

Gatsby reserves `parent`, `children`, `internal` and `fields`; alias such a field (`myParent: parent { id }`).

## Types

`createSchemaCustomization` declares the base fields (`contentId`, `locationId`, `remoteId`, `modified` as a Date,
`urlAlias`), so queries for them work even when there is no content yet. The fields of your selection are inferred;
declare them too (in your own `createSchemaCustomization`) when an empty site must still build:

```js
exports.createSchemaCustomization = ({ actions }) => actions.createTypes(`
  type ExponentialContent implements Node { name: String }
`);
```

Two sources (another parent, another siteaccess) need two plugin entries with different `typeName`s.

## Pages

```js
// gatsby-node.js of your site
exports.createPages = async ({ graphql, actions }) => {
  const { data } = await graphql('{ allExponentialContent { nodes { id urlAlias } } }');
  for (const node of data.allExponentialContent.nodes) {
    if (!/^[a-z0-9/_-]+$/.test(node.urlAlias)) continue; // a safe path only
    actions.createPage({ path: `/${node.urlAlias}/`, component: require.resolve('./src/templates/content.js'), context: { id: node.id } });
  }
};
```

Rich text: render `body.xml` with `@exponentialcms/react`'s `RichText` (Gatsby is React), which builds elements from
the parsed tree and keeps safe links only.

## Failed walks

The walk (`collectChildren` of `@exponentialcms/query`) throws when a page has no cursor, a cursor repeats, there are
more than `maxPages` pages, or a request fails. The plugin then:

1. creates no node,
2. touches every node of its type that the last build created (Gatsby deletes nodes that were neither created nor
   touched, so they all stay),
3. calls `reporter.panicOnBuild`: `gatsby build` stops; `gatsby develop` reports it and keeps the old content.

## Incremental builds

With `incremental` (the default) the plugin keeps the content digest of every node in its cache. A content whose
digest did not change is touched instead of created again. Content that is gone is neither created nor touched, and
Gatsby removes its node. `gatsby clean` clears the cache; the next build creates everything.

## Revalidation with webhooks

Point the site's webhook at your host's build hook (Gatsby Cloud, Netlify, a GitHub Action) through a small function
that checks the signature with `createWebhookReceiver()` of the client; read the body raw, or the signature breaks.

## Troubleshooting

- `Cannot query field "body" on type "Content"`: put class fields into an inline fragment.
- "reserves; use a GraphQL alias": rename the field in the selection.
- "could not be read completely": see the end of the message for the reason (HTTP status, repeated cursor ...).
- "node ... cannot be read": the parent id is wrong for the siteaccess, or the anonymous user may not read it.
- Nodes missing after a changed selection: run `gatsby clean` once.
