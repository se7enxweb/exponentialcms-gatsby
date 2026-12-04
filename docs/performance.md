# Performance

**What this is.** What a build with the plugin costs, on the CMS and in Gatsby, and the knobs that change it.
**When to use it.** Builds are slow, the CMS refuses queries as too complex, or you plan a large site.

Quick example, the cost of one build: `ceil(contents / pageSize)` requests, one after the other.

```text
5 000 articles, pageSize 100  ->  50 requests  ->  about 50 x 60 ms on the CMS (uncached ad-hoc queries)
```

## The walk

- One request per page, sequential (each page needs the previous page's cursor).
- Each request is an ad-hoc query: never served from the CMS's response cache. The server batches loading inside a
  request (50 contents with relations cost about a dozen SQL statements), so large pages are efficient.
- `pageSize` up to 100 (the server caps pages at 100). Larger pages mean fewer round trips.

## Complexity

The server refuses a query whose complexity passes `MaxComplexity` (1000): every field counts 1, a list counts its
page size times its fields. So roughly `pageSize x fields per content` must stay below 1000, where the fields include the
six the walk always reads (`id`, `remoteId`, `modified`, `location`, its `id`, `urlAlias`) and every nested field:

| Fields per content (all of them) | Largest safe `pageSize` (about) |
|---|---|
| up to 9 | 100 |
| 15 | 60 |
| 30 | 30 |
| 50 | 18 |

A nested list (`relations { ... }`, `variations(aliases: [...])`) multiplies again. When the build fails with
`COMPLEXITY_LIMIT`, lower `pageSize`.

## Rate limits

A build signed in with a key counts against the key's limit (600 requests per minute by default); anonymous builds
against the build machine's address (120 per minute). A walk of 50 pages is far below either.

## Gatsby's side

- `incremental` (default) touches unchanged nodes, which saves Gatsby's node and query work on large sites.
- Select only what pages use: every field is stored in the data layer and every queried field is written to page
  data.
- DSG (`defer: true`) moves rendering of rarely visited pages out of the build.

## Measuring

The plugin logs `exponential: N ExponentialContent nodes created, M unchanged` per entry. Gatsby's
`--verbose` shows the time of `source and transform nodes`. On the CMS, `exp:graphql:bench` measures a query.
