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

Every content is checked after the walk and before the first node is created. A reserved name creates nothing, keeps
this entry's nodes of the last build and fails the build through `reporter.panicOnBuild`, with the alias to use. See [docs/node-model.md](../../docs/node-model.md).
