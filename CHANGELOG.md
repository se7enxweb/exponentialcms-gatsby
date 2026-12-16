# Changelog

## 1.0.3 (2026-12-10)

- Updated: Published from GitHub Actions with npm provenance: the package page on npmjs.com links the commit
  and the workflow run that built this version. The code is the same as in 1.0.2.

## 1.0.2 (2026-12-09)

The first release on npm. The GitHub tag v1.0.0 marks an earlier state of this work and was never published
to npm; everything since the start of the package is listed here.

- Updated: The license expression is `MIT OR LGPL-2.1-or-later OR GPL-2.0-or-later`, in that order everywhere.
  LICENSING.md explains the choice, the texts are in the root (LICENSE-*) and in LICENSES/ with REUSE.toml, so
  GitHub and npm both detect the licenses.
- Added: CONTRIBUTING.md, and the release workflow: a tag `v<version>` on main publishes the package to npm with
  provenance after the release gates (metadata, license, docs, npm pack contents, publint, Are the types wrong?).
- Added: The `signal` option stops the walk; it reaches every request, and an aborted walk keeps the last build and fails it.
- Updated: A reserved field name fails the build through `panicOnBuild`, and every content is checked before the first node
  is created, so nothing of that run is created.
- Updated: A failed walk keeps only the nodes its own entry made in its last build (their ids are kept in Gatsby's cache),
  not those of other entries of the same type.
- Updated: documentation: a guide per topic, deep dives on the source plugin, the node model, incremental builds,
  failed walks, pages and rebuilds on webhooks, an API reference generated from TSDoc with an example for every export,
  and 10 runnable examples against a mock site and a Gatsby stand-in; CI type-checks every code block of the docs and
  runs the examples.
- Added: the Gatsby 5 source plugin: `gatsby-node.js` at the package root.
- Added: `sourceNodes()` on `collectChildren`: `ExponentialContent` nodes, nothing deleted after a failed walk,
  incremental builds through the plugin cache.
- Added: `pluginOptionsSchema()`, `createSchemaCustomization()` with explicit base types.
- Updated: node ids and the incremental cache key include the type, site, siteaccess, language (and parent for the
  cache); the options schema wants exactly one of `client` and `url`; `apiKeyEnv` reads the key from the environment
  and `apiKey` warns (plugin options are queryable); `gatsby` is an optional peer; `typesVersions` for `./gatsby-node`.
- Added: `@exponentialcms/gatsby/react` for page templates: `RichText`, `ExpImage` and `safeImageUrl` of `@exponentialcms/react` (React elements from the stored XML, unsafe link and image addresses dropped, width, height, srcset, sizes and lazy loading), tested on nodes as `sourceNodes` creates them. `@exponentialcms/react`, `@exponentialcms/richtext` and `react` are optional peers; the plugin entry imports none of them.
- Updated: the documentation no longer suggests rendering the server's `html` of a field with `dangerouslySetInnerHTML`; rich text and images render with the components of `/react`.
- Updated: the README follows the shared standard of the SDK: install with peers, rendering in templates, configuration and errors tables, a runtime table that says what CI really runs (Gatsby itself is replaced by a stand-in; React 18 is rendered), security and related packages; the API reference covers every entry point.
- Updated: CI runs the release gates as blocking checks.
- Added: types for the root `@exponentialcms/gatsby/gatsby-node.js` entry (`gatsby-node.d.ts`); the export had none, which Are the types wrong? reported.

