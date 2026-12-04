# Changelog

## 1.0.0 (not released yet)

- Added: the Gatsby 5 source plugin: `gatsby-node.js` at the package root.
- Added: `sourceNodes()` on `collectChildren`: `ExponentialContent` nodes, nothing deleted after a failed walk,
  incremental builds through the plugin cache.
- Added: `pluginOptionsSchema()`, `createSchemaCustomization()` with explicit base types.
