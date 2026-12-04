# Errors and retries

**What this is.** Every way a build with `@exponentialcms/gatsby` can fail, how each reaches Gatsby, and what is
retried. **When to use it.** A build failed, or you are deciding how robust builds must be.

Quick example, the message of a build that could not read everything:

```text
error exponential: the content below node 89 could not be read completely; 412 nodes of the last build were kept. HTTP 503
```

## How failures reach Gatsby

| Failure | How it surfaces | Nodes |
|---|---|---|
| any failure **during the walk** (network, HTTP, GraphQL error, a broken cursor, too many pages, a bad selection, a missing key variable, `client` and `url` both, an aborted `signal`) | `reporter.panicOnBuild(message, error)` | none created; this entry's nodes of the last build touched (kept) |
| a reserved field name in the selection (`parent`, `children`, `internal`, `fields`, `contentId`, `locationId`) | `reporter.panicOnBuild(message, error)`, checked before any node is created | none created; this entry's nodes of the last build touched (kept) |
| an invalid `typeName` (when the plugin is called without Gatsby's validation) | thrown `TypeError` | none |
| a content without a location | `reporter.warn('content 312 has no location, left out')` | that content gets no node; the build goes on |
| invalid options | Gatsby's validation, before `sourceNodes` runs | none |

`panicOnBuild` fails `gatsby build` with exit code 1. In `gatsby develop` it is reported and the server keeps
running with the old nodes.

## The messages

| Message (part) | Cause | Fix |
|---|---|---|
| `could not be read completely; N nodes of the last build were kept.` + the reason | the walk stopped; the reason follows | read the reason below |
| `HTTP 503`, `HTTP 502`, `No answer within 30000 ms`, `Network error` | the site was down or slow after the client's retries | build again; raise retries with a `client` of your own |
| `HTTP 401`, `FORBIDDEN` | the key | see [authentication.md](authentication.md) |
| `Cannot query field "title" on type "Content"` (`VALIDATION`) | a class field outside an inline fragment, or a renamed field | `... on ng_article { title }`; regenerate types |
| `COMPLEXITY_LIMIT` | `pageSize` times the fields of the selection is too complex | lower `pageSize` |
| `node 89 cannot be read` | the parent is not readable, not below the siteaccess's root, or does not exist | check `parentId` and `siteaccess` |
| `the server repeated the cursor ...` | a broken server or proxy | report it with the request id |
| `came twice at the same place (the tree changed during the walk)` | an editor moved content while the build read | build again |
| `more than N pages below node 89` | the subtree is larger than `pageSize * maxPages` | raise `maxPages`, or narrow `classes`/`depth` |
| `a page of the walk has no nodes or no pageInfo` | an answer that is not the API's | check `url` |
| `A selection may not hold a comment ...`, `unbalanced braces`, `is fields, not an operation` | the selection check | fix the selection |
| `The environment variable X is not set` | `apiKeyEnv` | set it in the build environment |
| `The plugin takes a client or a url, not both` / `needs a client or a url` | options | give exactly one |
| `the selection reads a field named children, which Gatsby or this plugin reserves` | a reserved name | alias it: `myChildren: children` |

## Retries

The plugin itself does not retry: one walk per build. The **client** retries each request: with `url`, the client the
plugin creates uses the client's defaults (3 attempts for network errors, timeouts, 502/503/504 and short rate limits,
30 s timeout per attempt). For builds that must survive a CMS deploy, pass a client with more attempts:

```ts
import { createClient } from '@exponentialcms/client';

export const buildClient = createClient({
  url: 'https://www.example.com',
  siteaccess: 'site',
  retry: { attempts: 8, baseDelayMs: 500, maxDelayMs: 8_000 },
  timeoutMs: 60_000,
});
```

(as `options.client`; see [configuration.md](configuration.md#a-client-of-your-own)). A failed build is retried by
building again: nothing of the failed run was kept but the last build's nodes.

## Cancelling

Pass an `AbortSignal` as the `signal` option. It reaches every request of the walk (a request in flight stops) and is
checked before each page. An abort is a failed walk: nothing is created, this entry's last build is kept, and
`panicOnBuild` names the signal's reason. A deadline for the whole walk:

```js
// gatsby-node.js of your own, calling the plugin's sourceNodes with a deadline
const { sourceNodes: exponentialSourceNodes } = require('@exponentialcms/gatsby');
exports.sourceNodes = (args) =>
  exponentialSourceNodes(args, { url: 'https://www.example.com', parentId: 89, selection: 'name', signal: AbortSignal.timeout(120_000) });
```

Without a signal, a hung request ends at the client's timeout (30 s by default, per attempt).
