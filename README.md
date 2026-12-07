# @exponentialcms/gatsby

[![CI](https://github.com/se7enxweb/exponentialcms-gatsby/actions/workflows/ci.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-gatsby/actions/workflows/ci.yml) [![Live integration](https://github.com/se7enxweb/exponentialcms-gatsby/actions/workflows/live.yml/badge.svg)](https://github.com/se7enxweb/exponentialcms-gatsby/actions/workflows/live.yml) [![License: MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later](https://img.shields.io/badge/license-MIT%20OR%20LGPL--2.1--or--later%20OR%20GPL--2.0--or--later-blue)](LICENSING.md)

A [Gatsby](https://www.gatsbyjs.com) 5 source plugin for the [Exponential CMS](https://github.com/se7enxweb/exponential),
for developers who build Gatsby sites from Exponential content: every content below a node becomes an `ExponentialContent` node. The walk reads every page with cursors; when it
cannot reach the end, the plugin creates nothing, keeps every node of the last build and fails the build. Explicit
base types, incremental builds through the plugin cache, and `RichText` and `ExpImage` for page templates. TypeScript, ESM and CommonJS, Node 20+, no runtime
dependencies, no import of `gatsby`.

## Install

```bash
npm i @exponentialcms/gatsby @exponentialcms/client @exponentialcms/query
# for RichText and ExpImage in page templates:
npm i @exponentialcms/react @exponentialcms/richtext
```

> Not on npm yet: until the first release, install from GitHub instead:
> `npm i github:se7enxweb/exponentialcms-gatsby github:se7enxweb/exponentialcms-client github:se7enxweb/exponentialcms-query`
> (and `github:se7enxweb/exponentialcms-react github:se7enxweb/exponentialcms-richtext` for the components).

Peer dependencies: `@exponentialcms/client` ^1.0.0 and `@exponentialcms/query` ^1.0.0 (required); `gatsby` ^5.0.0
(optional: never imported); `@exponentialcms/react` ^1.0.0, `@exponentialcms/richtext` ^1.0.0 and `react` 18 or later
for the `/react` entry only (optional). Exponential 6.0 or later with the GraphQL API switched on. More:
[docs/installation.md](docs/installation.md).

> New here? The [5-minute Hello World](https://github.com/se7enxweb/create-exponentialcms/blob/main/docs/getting-started.md) runs Exponential 6 in a container and puts a typed query on a page.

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

### Rendering rich text and images

Page templates render the fields with `@exponentialcms/gatsby/react`, which re-exports `RichText` and `ExpImage` of
`@exponentialcms/react`: React elements built from the stored XML (no `dangerouslySetInnerHTML`), unsafe link
addresses dropped, images with width, height, `srcset`, `sizes` and lazy loading. Add
`image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }` to the selection.

```tsx
// src/templates/content.tsx
import { ExpImage, RichText, type ImageValue } from '@exponentialcms/gatsby/react';

interface Props {
  data: { exponentialContent: { name: string; body: { xml: string | null } | null; image: ImageValue | null } };
}

export default function ContentTemplate({ data }: Props) {
  const node = data.exponentialContent;
  return (
    <article>
      <h1>{node.name}</h1>
      <ExpImage image={node.image} alias="i1200" srcSetAliases={['i480', 'i1200']} sizes="100vw" loading="eager" />
      <RichText xml={node.body?.xml} headingOffset={1} resolveLink={(l) => (l.nodeId ? `/node/${l.nodeId}/` : undefined)} />
    </article>
  );
}
```

More: [docs/pages.md](docs/pages.md).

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
- **Rendering for templates**: `RichText` and `ExpImage` (`/react`) without HTML strings.
- No import of `gatsby`, no runtime dependencies; ESM and CommonJS with types.

## API reference

Every export with its full TSDoc and a type-checked example: [docs/api-reference.md](docs/api-reference.md).

| Export | What it does |
|---|---|
| package root (`gatsby-node.js`) | the plugin: `sourceNodes`, `pluginOptionsSchema`, `createSchemaCustomization` |
| `sourceNodes(args, options)` | creates a node per content (id from `createNodeId` of the type, site, siteaccess, language and location id), touches unchanged ones when incremental; on a failed or aborted walk (`signal`), or a reserved field name, creates nothing, touches the nodes its entry made in the last build and calls `reporter.panicOnBuild` |
| `pluginOptionsSchema({ Joi })` | the options schema |
| `createSchemaCustomization({ actions }, options)` | declares `contentId`, `locationId`, `remoteId`, `modified`, `urlAlias` of the node type |
| `RichText`, `ExpImage`, `safeImageUrl` (`/react`) | the rich text and image components of `@exponentialcms/react`, for page templates |

## Configuration

The plugin options in short; every option with its validation: [docs/configuration.md](docs/configuration.md).

| Option | Type | Default |
|---|---|---|
| `url` or `client` | `string` or `Pick<ExponentialClient, 'request'>` | (exactly one is required) |
| `siteaccess` | `string` | the host's siteaccess |
| `apiKeyEnv` | `string` (the name of an environment variable) | none |
| `apiKey` | `string` | none (works, but warns: use `apiKeyEnv`) |
| `parentId` | `number` | (required) |
| `selection` | `string` | (required) |
| `classes` | `string[]` | all classes |
| `depth` | `number` | `1` |
| `language` | `string` | the siteaccess's language |
| `pageSize`, `maxPages` | `number` | `100`, `10000` |
| `sortField`, `sortOrder` | `string` | `PATH`, `ASC` |
| `typeName` | `string` | `ExponentialContent` |
| `incremental` | `boolean` | `true` |
| `signal` | `AbortSignal` | none (only when you call `sourceNodes` yourself) |

## Errors

The package defines no error classes. A failed walk does not throw: it reports through Gatsby and keeps the last
build's nodes. More: [docs/errors-and-retries.md](docs/errors-and-retries.md).

| Failure | How it surfaces |
|---|---|
| any failure during the walk: network, HTTP, GraphQL (`ExponentialGraphQLError` ... of `@exponentialcms/client`), a broken cursor, too many pages, a bad selection, a missing key variable, `client` and `url` both, an aborted `signal` | `reporter.panicOnBuild(message, error)`; no node created, this entry's nodes of the last build kept |
| a reserved field name in the selection (`parent`, `children`, `internal`, `fields`, `contentId`, `locationId`) | `reporter.panicOnBuild`, before any node is created |
| an invalid `typeName` when the plugin is called without Gatsby's validation | thrown `TypeError` |
| a content without a location | `reporter.warn(...)`; that content gets no node |
| invalid options | Gatsby's validation (`pluginOptionsSchema`), before `sourceNodes` runs |
| XML that does not parse, in `RichText` | `XmlParseError` of `@exponentialcms/richtext`, thrown during render |

## Runtime compatibility

| Runtime | Supported | Tested in CI |
|---|---|---|
| Node.js 20, 22, 24 (the build) | yes | yes |
| Gatsby 5.x | yes | not tested in CI: the tests use a stand-in of Gatsby's arguments (`actions`, `createNodeId`, `reporter`, `cache`) |
| React 18 (`/react`) | yes | yes (the tests render sourced nodes with `react-dom/server`, React 18 as Gatsby 5 uses) |
| Browsers (the `/react` components after hydration) | current | not tested in CI: standard React DOM output, no browser-specific API |
| Bun, Deno | not a target | no: Gatsby builds run on Node.js |
| ESM and CommonJS | both, typed (the root is CommonJS for Gatsby) | yes (`check:cjs`, publint, Are the types wrong?) |
| Exponential | 6.0 or later, GraphQL API on | yes, in the daily live integration job |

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
- Render rich text with `RichText` (`/react`), never the server's `html` with `dangerouslySetInnerHTML`: it builds
  React elements from the stored XML, drops unsafe link addresses and adds `rel="noopener noreferrer"` to new windows;
  `ExpImage` renders nothing for an unsafe image address.

More in [docs/guide.md](docs/guide.md).

## Related packages

- [@exponentialcms/client](https://github.com/se7enxweb/exponentialcms-client): the GraphQL client the plugin creates or takes.
- [@exponentialcms/query](https://github.com/se7enxweb/exponentialcms-query): the cursor walk and selection checks.
- [@exponentialcms/react](https://github.com/se7enxweb/exponentialcms-react): the `RichText` and `ExpImage` that `/react` re-exports.
- [@exponentialcms/richtext](https://github.com/se7enxweb/exponentialcms-richtext): the rich text parser behind `RichText`.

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

Exponential itself: [doc.exponential.earth](https://doc.exponential.earth/) and
[github.com/se7enxweb/exponential](https://github.com/se7enxweb/exponential).

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The checks CI runs:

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
