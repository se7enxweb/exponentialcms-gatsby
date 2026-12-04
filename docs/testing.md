# Testing with the mock

**What this is.** How to test a site's sourcing without Gatsby and without a CMS: call `sourceNodes` with a stand-in
of Gatsby's arguments and a client whose `fetch` answers like the site. **When to use it.** Unit tests of your
plugin options, your own `gatsby-node` wrappers, and CI checks of selections.

Quick example:

```ts
import { createHash } from 'node:crypto';
import { createClient } from '@exponentialcms/client';
import { sourceNodes, type GatsbyNodeInput } from '@exponentialcms/gatsby';

const created: GatsbyNodeInput[] = [];
const answer = { data: { children: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [{ id: 312, remoteId: 'r', modified: null, location: { id: 868 }, urlAlias: 'a', name: 'A' }] } } };
const cms = createClient({ url: 'https://test.invalid', fetch: async () => new Response(JSON.stringify(answer), { headers: { 'Content-Type': 'application/json' } }) });

await sourceNodes(
  {
    actions: { createNode: (node) => void created.push(node), touchNode: () => undefined },
    createNodeId: (input) => createHash('sha1').update(input).digest('hex'),
    createContentDigest: (input) => createHash('md5').update(JSON.stringify(input)).digest('hex'),
    reporter: { info: () => undefined, warn: () => undefined, panicOnBuild: (message) => { throw new Error(message); } },
  },
  { client: cms, parentId: 89, selection: 'name' },
);
// created[0].name === 'A', created[0].contentId === 312
```

## The stand-ins of the examples

| File | What it is |
|---|---|
| [`examples/_mock/gatsby.mts`](../examples/_mock/gatsby.mts) | `fakeGatsby()`: a node store, `createNode`, `touchNode`, `getNode`, `getNodesByType`, the cache, the reporter, and `finishBuild()` which deletes stale nodes as Gatsby does; `recordingJoi()` for the options schema |
| [`examples/_mock/tree.mts`](../examples/_mock/tree.mts) | `treeSite()`: a content tree that answers the walk with real cursors, `depth`, `classes`, `language`; switches for a failing site, a repeated cursor, a required key |
| [`examples/_mock/site.mts`](../examples/_mock/site.mts) | the generic mock of `/api/graphql` |

Copy them into your tests: they are part of the examples, not of the package.

## What to test

| Test | How |
|---|---|
| the options are valid | run `pluginOptionsSchema` with Gatsby's Joi (`gatsby-plugin-utils` has `testPluginOptionsSchema`) |
| your selection is accepted by the site | a contract test against a test site (never production), or `exp:graphql:query` on the CMS |
| your pages handle missing fields | nodes from the stand-in with fields left out |
| a failed walk fails the build | a `fetch` that answers 503: `panicOnBuild` must be called and nothing created |
| removed content disappears | two builds with `fakeGatsby().finishBuild()` in between (example 05) |

## Testing with Gatsby itself

The package's own CI does not install Gatsby. A site's CI should run `gatsby build` against a test site at least
once a day (the package's repository does this in its live job against a real Exponential site).
