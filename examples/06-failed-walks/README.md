# 06: Failed walks

**Shows:** what `sourceNodes()` does when the walk cannot reach the end, or is aborted through the `signal` option:
nothing is created, the nodes this entry made in its last build are touched (so Gatsby deletes none), and
`reporter.panicOnBuild` fails the build.

```bash
npm run build && npm run examples -- 06
```

| Cause | Message (part) |
|---|---|
| the site fails after the client's retries (503, network, timeout) | `could not be read completely; N nodes of the last build were kept. HTTP 503` |
| the server repeats a cursor | `the server repeated the cursor` |
| more pages than `maxPages` | `more than N pages below node` |
| a content comes twice (the tree changed during the walk) | `came twice at the same place` |
| the parent node cannot be read | `node 89 cannot be read` |
| a selection with a comment, a block string, unbalanced braces or an operation | the selection check's message, before any request |
| a missing `apiKeyEnv` variable, `client` and `url` both set | the option's message |

`panicOnBuild` fails `gatsby build`; in `gatsby develop` it is reported and the old nodes stay. See
[docs/failed-walks.md](../../docs/failed-walks.md).
