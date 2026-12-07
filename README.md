# @exponentialcms/gatsby

[![CI](https://github.com/se7enxweb/exponentialcms-gatsby/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-gatsby/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-gatsby/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-gatsby/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md) ![npm: not published yet](https://img.shields.io/badge/npm-not%20published%20yet-lightgrey)

A [Gatsby](https://www.gatsbyjs.com) 5 source plugin for the [Exponential CMS](https://github.com/se7enxweb/exponential):
every content below a node becomes an `ExponentialContent` node. The walk reads every page with cursors; when it
cannot reach the end, the plugin creates nothing, keeps every node of the last build and fails the build. Explicit
base types, incremental builds through the plugin cache. TypeScript, ESM and CommonJS, Node 20+, no runtime
dependencies, no import of `gatsby`.

> Status: 1.0.0, not published yet. Peers: `@exponentialcms/client`, `@exponentialcms/query`.

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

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
| `sourceNodes(args, options)` | creates a node per content (id from `createNodeId` of the type, site, siteaccess, language and location id), touches unchanged ones when incremental; on a failed or aborted walk (`signal`), or a reserved field name, creates nothing, touches the nodes its entry made in the last build and calls `reporter.panicOnBuild` |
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

## Features

- **One node per content location** below a node, typed `ExponentialContent` (or your `typeName`), with `contentId`,
  `locationId`, `remoteId`, `modified`, `urlAlias` and the fields of your GraphQL `selection`.
- **A complete walk or nothing**: cursor pagination over every page; a walk that cannot reach the end, is aborted, or
  reads a reserved field name creates nothing, keeps this entry's nodes of the last build and fails the build.
- **Incremental builds**: unchanged nodes are touched through Gatsby's cache; removed content is deleted by Gatsby.
- **Explicit base types**, so page queries work on an empty site.
- **Several entries**: siteaccesses, languages, subtrees and types without colliding node ids.
- **Keys out of the data layer**: `apiKeyEnv` names an environment variable; `apiKey` warns.
- **Options validated by Gatsby** before the build (`pluginOptionsSchema`).
- No import of `gatsby`, no runtime dependencies; ESM and CommonJS with types.

## Compatibility

| | Supported | Tested in CI |
|---|---|---|
| Node.js | 20, 22, 24 | yes |
| Gatsby | 5.x (optional peer, never imported) | no: tested against a stand-in of Gatsby's arguments |
| `@exponentialcms/client`, `@exponentialcms/query` | 1.x (peers) | yes |
| Exponential | 6.0 and later, GraphQL API on | daily live job against a site |

## Documentation

Start at **[docs/README.md](docs/README.md)**: reading paths for beginners, Gatsby developers, operations and
maintainers.

| | |
|---|---|
| [Getting started](docs/getting-started.md) | from a Gatsby site to pages of CMS content |
| [Installation](docs/installation.md), [Configuration](docs/configuration.md) | versions; every option |
| [API reference](docs/api-reference.md) | every export, generated from the source |
| [Source plugin](docs/source-plugin.md), [Node model](docs/node-model.md), [Pages](docs/pages.md) | how it works and how to use the nodes |
| [Incremental builds](docs/incremental-builds.md), [Failed walks](docs/failed-walks.md), [Rebuilds on webhooks](docs/rebuilds-with-webhooks.md) | builds in production |
| [Authentication](docs/authentication.md), [Errors](docs/errors-and-retries.md), [Caching](docs/caching.md), [SSG/DSG/SSR](docs/rendering-ssr-ssg-edge.md), [Languages](docs/i18n.md) | guides |
| [Testing](docs/testing.md), [Security](docs/security.md), [Performance](docs/performance.md) | |
| [Troubleshooting](docs/troubleshooting.md), [FAQ](docs/faq.md), [Glossary](docs/glossary.md), [Exponential background](docs/exponential-background.md) | help |
| [Upgrading](docs/upgrading.md), [Maintainers](docs/maintainers.md) | policy and development |
| [Examples](examples/README.md) | 10 runnable programs |

## Development

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run check:cjs && npm run docs:check && npm run examples
```

## License

Available under the MIT License, the GNU Lesser General Public License v2.1 or later, or the GNU General Public
License v2.0 or later, at your choice: `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`.

Copyright (c) 2026 7x (se7enx.com); Copyright (C) Exponential Foundation and 7x. See [LICENSING.md](LICENSING.md)
and the license texts [LICENSE-MIT](LICENSE-MIT), [LICENSE-LGPL-2.1-or-later](LICENSE-LGPL-2.1-or-later) and
[LICENSE-GPL-2.0-or-later](LICENSE-GPL-2.0-or-later).
