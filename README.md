# @exponentialcms/gatsby

[![CI](https://github.com/se7enxweb/exponentialcms-gatsby/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-gatsby/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-gatsby/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-gatsby/actions/workflows/live.yml)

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
| `sourceNodes(args, options)` | creates a node per content (id from `createNodeId` of the type, site, siteaccess, language and location id), touches unchanged ones when incremental; on a failed walk touches the nodes of the last build and calls `reporter.panicOnBuild` |
| `pluginOptionsSchema({ Joi })` | the options schema |
| `createSchemaCustomization({ actions }, options)` | declares `contentId`, `locationId`, `remoteId`, `modified`, `urlAlias` of the node type |

Options: `client` or `url` (exactly one; + `siteaccess`, `apiKeyEnv`), `parentId`, `selection`, `classes`, `depth`, `language`,
`pageSize`, `maxPages`, `sortField`, `sortOrder`, `typeName` (default `ExponentialContent`), `incremental` (default
true).

## Security

- Selections are checked with `checkSelection` when `sourceNodes` starts the walk (in `walkChildren` of
  `@exponentialcms/query`), before any request; a bad selection fails the build through `panicOnBuild`. Values travel
  as GraphQL variables.
- A walk that cannot reach the end deletes nothing: the nodes of the last build are touched, so Gatsby keeps them, and
  the build fails (`panicOnBuild`) instead of publishing a partial site.
- Give an API key by the name of its environment variable: `apiKeyEnv: 'EXPONENTIAL_API_KEY'`. The plugin reads the
  variable when it runs. Do not pass the key itself as `apiKey`: Gatsby keeps plugin options in its data layer, where
  any page query can read them (`allSitePlugin { nodes { pluginOptions } }`), and in its cache folder. The plugin
  warns when `apiKey` is used.
- The fields Gatsby reserves (`parent`, `children`, `internal`, `fields`) and the plugin's own (`contentId`,
  `locationId`) are refused in the selection; use a GraphQL alias.

More in [docs/guide.md](docs/guide.md).

## License

GNU General Public License v2.0 or (at your option) any later version. Copyright (C) Exponential Foundation and 7x.
