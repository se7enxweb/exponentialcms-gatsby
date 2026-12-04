# Documentation of @exponentialcms/gatsby

**What this is.** The map of every page about `@exponentialcms/gatsby`, the Gatsby 5 source plugin for the
Exponential CMS, with reading paths for each kind of reader. **When to use it.** Start here.

Quick example, the whole plugin in `gatsby-config.js`:

```js
module.exports = {
  plugins: [
    { resolve: '@exponentialcms/gatsby', options: { url: 'https://www.example.com', siteaccess: 'site', parentId: 89, depth: 3, selection: 'name' } },
  ],
};
```

## Start here

| You are | Read, in this order |
|---|---|
| **new to Exponential or to Gatsby sourcing** | [getting-started.md](getting-started.md), [exponential-background.md](exponential-background.md), [examples 01 to 04](../examples/README.md), [glossary.md](glossary.md) |
| **a Gatsby developer** building the site | [source-plugin.md](source-plugin.md), [node-model.md](node-model.md), [pages.md](pages.md), [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md), [configuration.md](configuration.md), [testing.md](testing.md) |
| **operations** (builds, hosting, the CMS side) | [rebuilds-with-webhooks.md](rebuilds-with-webhooks.md), [failed-walks.md](failed-walks.md), [incremental-builds.md](incremental-builds.md), [security.md](security.md), [performance.md](performance.md), [troubleshooting.md](troubleshooting.md) |
| **a maintainer** of this package | [maintainers.md](maintainers.md), [api-reference.md](api-reference.md), [upgrading.md](upgrading.md), [testing.md](testing.md) |

## All pages

### Guides

| Page | What it covers |
|---|---|
| [getting-started.md](getting-started.md) | from an empty Gatsby site to pages of Exponential content |
| [installation.md](installation.md) | npm, pnpm, Yarn, Bun, Deno; Gatsby and Node versions; module formats |
| [configuration.md](configuration.md) | every plugin option: type, default, example, validation |
| [authentication.md](authentication.md) | anonymous builds, `apiKeyEnv`, why never `apiKey`, a client of your own |
| [errors-and-retries.md](errors-and-retries.md) | every failure, how it reaches the build, retries |
| [caching.md](caching.md) | Gatsby's cache, the plugin's digests, the CMS's caches |
| [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md) | SSG, DSG and SSR pages with sourced content; why there is no edge sourcing |
| [i18n.md](i18n.md) | languages and siteaccesses as plugin entries |
| [testing.md](testing.md) | the Gatsby stand-in and the mock site |
| [security.md](security.md) | keys, selections, rich text, failed builds |
| [performance.md](performance.md) | walk size, page size, complexity, build time |
| [guide.md](guide.md) | the plugin on one page |

### Deep dives

| Page | What it covers |
|---|---|
| [source-plugin.md](source-plugin.md) | what `sourceNodes` does, step by step |
| [node-model.md](node-model.md) | node ids, fields, types, reserved names, schema customization |
| [incremental-builds.md](incremental-builds.md) | digests, touch versus create, deletion |
| [failed-walks.md](failed-walks.md) | why a failed walk keeps the last build |
| [pages.md](pages.md) | `createPages`, templates, rich text, images |
| [rebuilds-with-webhooks.md](rebuilds-with-webhooks.md) | rebuilding the site when content changes |

### Reference

| Page | What it covers |
|---|---|
| [api-reference.md](api-reference.md) | every export, generated from the source's TSDoc |
| [exponential-background.md](exponential-background.md) | the server: end point, keys, siteaccesses, content model, datatypes, cache tags, events, webhooks |
| [glossary.md](glossary.md) | the terms these pages use |
| [troubleshooting.md](troubleshooting.md) | symptom, cause, fix |
| [faq.md](faq.md) | short answers |
| [upgrading.md](upgrading.md) | versions, deprecation policy, upgrading |
| [maintainers.md](maintainers.md) | architecture, build, CI, adding options, releasing |

## Conventions of these pages

- Every TypeScript block is compiled in CI against the built package; JavaScript blocks (`gatsby-config.js`) are
  parsed. A few ambient names (`client`, `gatsbyArgs`, `request`) and the parts of Gatsby the blocks use are declared
  in `scripts/doc-globals.d.ts` and `scripts/doc-shims.d.ts`.
- Examples use `https://www.example.com`, node 89 as the parent and `expk_...` placeholders for keys.
