# Examples

**What this is.** Runnable programs, one feature each, that cover every export of `@exponentialcms/gatsby`. Each runs
against the mock site in [`_mock/`](_mock/) and a stand-in for Gatsby's node store, asserts what it prints, and runs
in CI. Gatsby itself is not needed. **When to use it.** Copy the one closest to your need.

Quick example, run them all:

```bash
npm ci && npm run build && npm run examples
```

Run one by its number: `npm run examples -- 05`.

| # | Example | Shows |
|---|---|---|
| 01 | [quickstart](01-quickstart/) | `sourceNodes`, the node fields |
| 02 | [url-siteaccess-and-key](02-url-siteaccess-and-key/) | `url`, `siteaccess`, `apiKeyEnv`, `apiKey`, `ExponentialGatsbyOptions` |
| 03 | [options-schema](03-options-schema/) | `pluginOptionsSchema`, `JoiLike`, `JoiSchemaLike` |
| 04 | [schema-customization](04-schema-customization/) | `createSchemaCustomization`, `SchemaCustomizationArgsLike` |
| 05 | [incremental-builds](05-incremental-builds/) | `incremental`, digests, deletion of removed content |
| 06 | [failed-walks](06-failed-walks/) | nothing created, nothing deleted, `panicOnBuild` |
| 07 | [reserved-fields](07-reserved-fields/) | reserved field names and aliases |
| 08 | [several-sources](08-several-sources/) | siteaccesses, languages, `typeName`, node ids |
| 09 | [pages-from-nodes](09-pages-from-nodes/) | `GatsbyNodeInput`, `createPages` by URL alias |
| 10 | [rebuild-on-webhook](10-rebuild-on-webhook/) | a signed webhook that starts a build |

The mocks: [`_mock/site.mts`](_mock/site.mts) answers like `/api/graphql`, [`_mock/tree.mts`](_mock/tree.mts) holds the
content tree and answers the walk with real cursors, and [`_mock/gatsby.mts`](_mock/gatsby.mts) is the Gatsby
stand-in (`SourceNodesArgsLike`, deletion of stale nodes at the end of a build, a recording Joi).
