# The source plugin (deep dive)

**What this is.** Exactly what happens when Gatsby calls the plugin: which Gatsby APIs it implements, in which order,
and what `sourceNodes` does step by step. **When to use it.** Debugging a build, wrapping the plugin in a `gatsby-node`
of your own, or reviewing its behavior.

Quick example, calling it from a `gatsby-node.ts` of your own (Gatsby normally calls it for you):

```ts
import { createClient } from '@exponentialcms/client';
import { sourceNodes } from '@exponentialcms/gatsby';

const cms = createClient({ url: 'https://www.example.com', siteaccess: 'site' });
await sourceNodes(gatsbyArgs, { client: cms, siteaccess: 'site', parentId: 89, selection: 'name' });
```

## The Gatsby APIs

The package root's `gatsby-node.js` exports three functions; Gatsby calls them for each plugin entry:

| Gatsby API | Function | When | Does |
|---|---|---|---|
| `pluginOptionsSchema` | `pluginOptionsSchema({ Joi })` | before the build | validates the entry's options, fills defaults |
| `createSchemaCustomization` | `createSchemaCustomization({ actions }, options)` | before sourcing | declares the base fields of the node type |
| `sourceNodes` | `sourceNodes(args, options)` | sourcing | reads the content and creates or touches nodes |

## `sourceNodes`, step by step

1. **Type name.** `typeName` (default `ExponentialContent`), checked against `^[A-Z][A-Za-z0-9_]*$`.
2. **Source key.** `[type, site, siteaccess, language]` as JSON; the site is `url`, or your client's `endpoint`. It
   goes into every node id and the cache key.
3. **Warning** when `apiKey` is set.
4. **The walk.** `collectChildren(client, { parentId, selection: selection + ' urlAlias', classes, depth, language,
   pageSize, maxPages, sortField, sortOrder })` from `@exponentialcms/query`. The client is created from the options
   here (inside the error handling, so a missing key variable fails like a failed walk). The walk:
   - checks the selection, then requests `children(parentId:, first:, after:, ...)` page by page, default order
     `PATH ASC`;
   - always reads `id`, `remoteId`, `modified`, `location { id }`;
   - throws when the parent cannot be read, a page is malformed, a content comes twice, a cursor repeats or is
     missing, or more than `maxPages` pages come.
5. **On failure:** touch every node of the type (`getNodesByType(type)`), call
   `reporter.panicOnBuild('... could not be read completely; N nodes of the last build were kept. <reason>', error)`,
   create nothing, return.
6. **Previous digests.** With `incremental` and a cache: `cache.get('exponential-digests:<source key>:<parentId>')`.
7. **For each content:**
   - no location: `reporter.warn`, skip;
   - node id: `createNodeId('exponential-<source key>-<location id>')`;
   - fields: every field read but `id`; a reserved name throws; `contentId` and `locationId` added;
   - digest: `createContentDigest(fields)`;
   - unchanged digest and `getNode(id)` finds it: `touchNode`; otherwise `createNode({ ...fields, id, parent: null,
     children: [], internal: { type, contentDigest } })`.
8. **Store digests** (all of this build's ids) when incremental.
9. **Log** `exponential: N <type> nodes created, M unchanged`.

## What Gatsby does around it

At the end of sourcing Gatsby deletes every node of the plugin that was neither created nor touched. That is how
removed content leaves the site, and why a failed walk touches everything.

## A gatsby-node of your own

To add behavior (logging, a second source, a different client per environment), call the exports from your own
`gatsby-node` instead of listing the plugin. Keep the three exports together:

```ts
// gatsby-node.ts of your site, with a local plugin folder plugins/cms/ that re-exports these
import { createSchemaCustomization, pluginOptionsSchema, sourceNodes } from '@exponentialcms/gatsby';

export { createSchemaCustomization, pluginOptionsSchema, sourceNodes };
```
