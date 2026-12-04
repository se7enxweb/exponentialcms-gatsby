# 04: Schema customization

**Shows:** `createSchemaCustomization()` and `SchemaCustomizationArgsLike`.

```bash
npm run build && npm run examples -- 04
```

The plugin declares five fields of its node type; Gatsby infers the rest from the nodes:

| Field | Type | From |
|---|---|---|
| `contentId` | `Int!` | the content object id |
| `locationId` | `Int!` | the location (node) id |
| `remoteId` | `String` | the object's remote id |
| `modified` | `Date` with `@dateformat` | the last modification, ISO 8601 |
| `urlAlias` | `String` | the location's URL alias |

Because they are declared, a page query for `allExponentialContent { nodes { contentId urlAlias } }` works on a site
with no content yet. A field of your selection that no node has yet is unknown to Gatsby: declare it yourself (see
[docs/node-model.md](../../docs/node-model.md)).
