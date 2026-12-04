# Troubleshooting

**What this is.** Symptoms, causes and fixes for builds with `@exponentialcms/gatsby`. **When to use it.** A build
fails, or the data layer does not hold what you expect.

Quick example, the first check: the plugin's line in the build log.

```text
info exponential: 412 ExponentialContent nodes created, 0 unchanged
```

No such line means the plugin did not run (not in `plugins`, or a validation error above it).

## Build fails

| Symptom | Cause | Fix |
|---|---|---|
| `could not be read completely ... HTTP 404` / `DISABLED` | the GraphQL API is off in that siteaccess | `exp:graphql:enable --siteaccess=<name> --apply` on the CMS |
| `could not be read completely ... HTTP 401` | the key | [authentication.md](authentication.md) |
| `Cannot query field "x" on type "Content"` | a class field outside a fragment, or the naming style is `pascal` | `... on ng_article { x }`; check the type names in the playground |
| `COMPLEXITY_LIMIT` | page size times selection | lower `pageSize` ([performance.md](performance.md)) |
| `more than N pages` | the subtree is larger than expected | raise `maxPages` or narrow the walk |
| `came twice at the same place` | content moved during the build | build again |
| `The environment variable ... is not set` | `apiKeyEnv` | set it in the host's build settings |
| `the selection reads a field named children` | a reserved name | `myChildren: children { ... }` |
| Gatsby: `"parentId" is required` and similar | options validation | [configuration.md](configuration.md#validation) |
| `ExponentialShieldChallengeError` in the reason | the CMS's request shield wants a browser check | exempt `/api/**` on the CMS |

## Data looks wrong

| Symptom | Cause | Fix |
|---|---|---|
| fewer nodes than contents in the administration | `depth` too low, `classes` too narrow, content the build's user may not read, content without a location | widen the options; check the warnings |
| the parent itself is missing | `parentId` is the parent, not included | use its parent, or query it separately |
| two nodes for one content | the content has two locations below the parent (one node per location) | use `contentId` to de-duplicate, or filter on the main location |
| a field is missing in GraphiQL | no node has it yet (inferred types) | declare it ([node-model.md](node-model.md)) |
| a field is a string with markup | the datatype has no GraphQL mapping (`mapped: false`) | read it as text; see [exponential-background.md](exponential-background.md#datatypes-and-their-graphql-types) |
| German entry shows English text | no translation: the siteaccess's fallback was read | filter on `language` ([i18n.md](i18n.md)) |
| content of one entry vanished after adding another | both entries have the same type and overlap: same node ids | give each entry its own `typeName` |

## Builds

| Symptom | Cause | Fix |
|---|---|---|
| every build creates every node | `incremental: false`, or the cache is cleared each build (some CI setups) | keep `.cache/` between builds |
| content published but not on the site | no build was started | webhook to a build hook ([rebuilds-with-webhooks.md](rebuilds-with-webhooks.md)) |
| a warning `the apiKey plugin option is readable` | `apiKey` used | switch to `apiKeyEnv` |

## Getting help

Collect the plugin's log lines, the full `panicOnBuild` message, your options (without keys), and from the CMS the
request id of a failing request (the client's error carries it; run the walk's query in the CMS playground to compare).
