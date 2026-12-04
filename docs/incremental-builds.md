# Incremental builds (deep dive)

**What this is.** How the plugin reuses Gatsby's cache between builds: what it stores, when a node is touched or
created, how removed content goes, and the edge cases. **When to use it.** Large sites, slow builds, or nodes that
look stale or vanish.

Quick example, the log of a second build after one article changed:

```text
info exponential: 1 ExponentialContent nodes created, 411 unchanged
```

## What is stored

After every successful walk the plugin stores, in Gatsby's plugin cache, a map of node id to content digest under:

```text
exponential-digests:["ExponentialContent","https://www.example.com","site",""]:89
```

(type, site, siteaccess, language, then `parentId`). A failed walk stores nothing, so the next build compares with the
last successful one.

## Touch or create

For each content of this build:

| Condition | Action |
|---|---|
| `incremental` is off, or Gatsby gave no cache | create |
| no digest from the last build for this node id | create |
| a different digest (any selected field changed, `modified` included) | create (Gatsby replaces the node) |
| the same digest, and `getNode(id)` finds the node | touch |
| the same digest, but the node is gone (cache and store out of step) | create |

Content that was in the last build but not in this one is neither created nor touched: Gatsby deletes its node.

## What incremental saves, and what not

| Saved | Not saved |
|---|---|
| Gatsby's work on unchanged nodes (schema inference, query re-runs for pages of unchanged nodes) | the walk: every build reads every content from the CMS |

Reading everything each build is deliberate: it is the only way to see what was removed, and Exponential has no
"changed since" query for a subtree.

## Changing options between builds

| Change | Effect on the next build |
|---|---|
| `selection` | digests differ: every node is created again |
| `classes`, `depth` | new contents created, contents now outside deleted, the rest touched |
| `parentId` | a new cache key: everything created; nodes outside the new subtree deleted |
| `typeName`, `url`, `siteaccess`, `language` | new node ids: everything created, all old nodes deleted |
| `incremental: false` | everything created; same ids, nothing deleted |

## Where the cache lives

In Gatsby's `.cache/`. Hosts that keep `.cache/` between builds (Netlify with its Gatsby plugin, Gatsby Cloud, CI with
a cache step) get incremental builds; a fresh checkout every time gets full builds, which are equally correct.
`gatsby clean` empties it.
