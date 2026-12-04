# @exponentialcms/gatsby

A [Gatsby](https://www.gatsbyjs.com) 5 source plugin for the [Exponential CMS](https://github.com/se7enxweb/exponential):
every content below a node becomes an `ExponentialContent` node. The walk reads every page with cursors; when it
cannot reach the end, the plugin creates nothing, keeps every node of the last build and fails the build. Explicit
base types, incremental builds through the plugin cache. TypeScript, ESM and CommonJS, Node 20+, no runtime
dependencies, no import of `gatsby`.

> Status: 1.0.0, not published yet. Peers: `@exponentialcms/client`, `@exponentialcms/query`.

```sh
npm install @exponentialcms/client @exponentialcms/query @exponentialcms/gatsby
```

## Quick start

```js
// gatsby-config.js
module.exports = {
  plugins: [
    {
      resolve: '@exponentialcms/gatsby',
      options: {
        url: 'https://www.example.com',
        siteaccess: 'site',
        parentId: 89,
        depth: 3,
        classes: ['ng_article'],
        selection: 'name ... on ng_article { body { xml } }',
      },
    },
  ],
};
```

```graphql
{
  allExponentialContent(sort: { modified: DESC }) {
    nodes { id contentId locationId urlAlias name body { xml } }
  }
}
```

## API

| Export | What it does |
|---|---|
| package root (`gatsby-node.js`) | the plugin: `sourceNodes`, `pluginOptionsSchema`, `createSchemaCustomization` |
| `sourceNodes(args, options)` | creates a node per content (id `createNodeId("exponential-<locationId>")`), touches unchanged ones when incremental; on a failed walk touches the nodes of the last build and calls `reporter.panicOnBuild` |
| `pluginOptionsSchema({ Joi })` | the options schema |
| `createSchemaCustomization({ actions }, options)` | declares `contentId`, `locationId`, `remoteId`, `modified`, `urlAlias` of the node type |

Options: `client` or `url` (+ `siteaccess`, `apiKey`), `parentId`, `selection`, `classes`, `depth`, `language`,
`pageSize`, `maxPages`, `sortField`, `sortOrder`, `typeName` (default `ExponentialContent`), `incremental` (default
true).

## Security

- Selections are checked with `checkSelection`; values travel as GraphQL variables.
- A walk that cannot reach the end deletes nothing: the nodes of the last build are touched, so Gatsby keeps them, and
  the build fails (`panicOnBuild`) instead of publishing a partial site.
- Give an API key through the environment (`apiKey: process.env.EXPONENTIAL_API_KEY`), never in the repository. Gatsby
  writes plugin options into its cache folder, so keep `.cache` out of anything you publish.
- The fields Gatsby reserves (`parent`, `children`, `internal`, `fields`) and the plugin's own (`contentId`,
  `locationId`) are refused in the selection; use a GraphQL alias.

More in [docs/guide.md](docs/guide.md).

## License

GNU General Public License v2.0 or (at your option) any later version. Copyright (C) Exponential Foundation and 7x.
