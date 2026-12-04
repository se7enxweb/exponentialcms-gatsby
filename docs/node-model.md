# The node model (deep dive)

**What this is.** What a node of this plugin looks like: its id, its fields, its type, which names are reserved, and
how to declare types for fields Gatsby cannot infer. **When to use it.** Writing page queries, de-duplicating, or a
site that must build with no content.

Quick example, one node as the plugin creates it:

```json
{
  "id": "a6f1b1...",
  "parent": null,
  "children": [],
  "internal": { "type": "ExponentialContent", "contentDigest": "9c2e..." },
  "contentId": 312,
  "locationId": 868,
  "remoteId": "8f2c...",
  "modified": "2026-11-01T09:00:00+00:00",
  "urlAlias": "fitness/ten-minutes-of-mobility",
  "name": "Ten minutes of mobility",
  "title": "Ten minutes of mobility"
}
```

## Fields

| Field | From | Always there |
|---|---|---|
| `id` | `createNodeId('exponential-' + [type, site, siteaccess, language] + '-' + locationId)` | yes |
| `contentId` | the content object id (the API's `id`) | yes |
| `locationId` | the location (node) id | yes |
| `remoteId` | the object's remote id | yes (may be null) |
| `modified` | ISO 8601 | yes (may be null) |
| `urlAlias` | the location's URL alias in the siteaccess | yes (may be null) |
| everything in `selection` | as the API answers it | when selected and readable |

Nested objects stay nested (`intro { html }` is `intro.html`). Relations (`ezobjectrelationlist`) come as nested
content objects, not as links between Gatsby nodes.

## One node per location

A content placed in two locations below `parentId` gives two nodes with the same `contentId`. Pages are per location
(each has its own URL alias). To list each content once, group by `contentId` or filter on the main location:
select `mainLocation { id }` and compare it with `locationId`.

## Node ids

The id depends on the type, the site, the siteaccess, the language and the location, **not** on `parentId`,
`selection` or `classes`. Consequences:

- two entries that differ in siteaccess or language never share nodes;
- two entries of one type with overlapping subtrees share the overlapping nodes; give them different `typeName`s;
- changing `typeName`, `url`, `siteaccess` or `language` changes every id: the next build creates all nodes and
  Gatsby deletes the old ones.

## Reserved names

| Name | Why | Use instead |
|---|---|---|
| `parent`, `children`, `internal`, `fields` | Gatsby's own node fields | `myParent: parent`, `myChildren: children { ... }` |
| `contentId`, `locationId` | the plugin's | an alias |

`children` is an ordinary field of every Exponential content (the list below it); select it under an alias.

## Declared and inferred types

`createSchemaCustomization` declares `contentId: Int!`, `locationId: Int!`, `remoteId: String`,
`modified: Date @dateformat` and `urlAlias: String`. Everything else Gatsby infers from the nodes, so a field no node
has (an empty site, an optional field no content filled yet) does not exist in the schema and page queries naming it
fail. Declare those in your site:

```ts
import type { GatsbyNode } from 'gatsby';

export const createSchemaCustomization: GatsbyNode['createSchemaCustomization'] = ({ actions }) => {
  actions.createTypes(`
    type ExponentialContent implements Node {
      name: String
      title: String
      intro: ExponentialRichText
    }
    type ExponentialRichText { html: String }
  `);
};
```

Gatsby merges your declaration with the plugin's.

## Types per entry

Each entry with its own `typeName` gets its own declaration and queries (`allCmsRecipe`). Entries sharing a type share
one declaration (it is declared once per entry, with the same fields).
