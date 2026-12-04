# Changelog

## 1.0.0 (not released yet)

- Added: the Gatsby 5 source plugin: `gatsby-node.js` at the package root.
- Added: `sourceNodes()` on `collectChildren`: `ExponentialContent` nodes, nothing deleted after a failed walk,
  incremental builds through the plugin cache.
- Added: `pluginOptionsSchema()`, `createSchemaCustomization()` with explicit base types.
- Updated: node ids and the incremental cache key include the type, site, siteaccess, language (and parent for the
  cache); the options schema wants exactly one of `client` and `url`; `apiKeyEnv` reads the key from the environment
  and `apiKey` warns (plugin options are queryable); `gatsby` is an optional peer; `typesVersions` for `./gatsby-node`.
