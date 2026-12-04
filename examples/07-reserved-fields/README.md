# 07: Reserved field names

**Shows:** the names the selection may not read as they are, and the alias that reads them anyway.

```bash
npm run build && npm run examples -- 07
```

| Name | Reserved by | Read it as |
|---|---|---|
| `parent`, `children`, `internal`, `fields` | Gatsby (every node has them) | `myParent: parent`, `myChildren: children { ... }` ... |
| `contentId`, `locationId` | the plugin (the object and location ids) | an alias, or use the plugin's own field |

`id` is not refused: the plugin moves the content's `id` to `contentId` and gives the node Gatsby's id.

The check runs on each node after the walk, so it **throws** from `sourceNodes` rather than calling `panicOnBuild`;
Gatsby reports it as a plugin error and the build stops. See [docs/node-model.md](../../docs/node-model.md).
