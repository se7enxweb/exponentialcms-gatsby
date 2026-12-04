# 08: Several sources

**Shows:** several plugin entries in one site: other siteaccesses, other languages, other subtrees, other types.

```bash
npm run build && npm run examples -- 08
```

A node's id comes from Gatsby's `createNodeId` of the type, the site (`url`, or the client's end point), the
siteaccess, the language and the location id. So:

| Entries differ in | Node ids | In queries |
|---|---|---|
| siteaccess or language | different, both kept | one type; filter by `language` (select it) |
| `typeName` | different | `allExponentialContent`, `allCmsRecipe` ... |
| only `parentId` (same type, siteaccess, language) | **the same** for a location both subtrees hold | one node; both entries create it |

Give each entry its own `typeName` when their subtrees overlap. A failed walk of one entry touches only the nodes
**that entry** made in its last build (their ids are kept in Gatsby's cache); the other entries keep theirs by their
own runs.
