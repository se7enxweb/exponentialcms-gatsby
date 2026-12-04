# 05: Incremental builds

**Shows:** the `incremental` option (default `true`): the plugin keeps a digest per node in Gatsby's cache and touches
nodes whose content did not change; Gatsby deletes nodes that were neither created nor touched.

```bash
npm run build && npm run examples -- 05
```

| Build | Content | Plugin | Gatsby |
|---|---|---|---|
| 1 | 4 contents | creates 4 | keeps 4 |
| 2 | one renamed, one removed | creates 1, touches 2 | deletes the removed one |
| 3 (`incremental: false`) | unchanged | creates 3 again | deletes nothing |

The plugin still reads **every** content each build (one walk): incremental saves Gatsby's work on nodes, not the
requests. The cache lives in Gatsby's `.cache/`; `gatsby clean` empties it and the next build creates every node.
See [docs/incremental-builds.md](../../docs/incremental-builds.md).
