# Failed walks (deep dive)

**What this is.** Why and how the plugin refuses to publish a partial site: what counts as a failed walk, what the
plugin does then, and how to recover. **When to use it.** A build failed with "could not be read completely", or you
want to know what a CMS outage does to the site.

Quick example, the build log of a failed walk:

```text
error exponential: the content below node 89 could not be read completely; 412 nodes of the last build were kept. HTTP 503
```

## Why

Gatsby deletes every node a plugin neither creates nor touches. A plugin that created only the contents it managed to
read before an error would make Gatsby delete the rest: one timeout during a build would take most of the site
offline. This plugin never does that.

## What counts as failed

Anything that stops the walk before its last page: an HTTP error after the client's retries, a timeout, a network
error, a GraphQL error (complexity, validation, rights), a page without `pageInfo`, a missing or repeated cursor, a
content seen twice, more than `maxPages` pages, an unreadable parent, a refused selection, and option problems found
when the build runs (a missing key variable, `client` and `url` both).

## What the plugin does

1. creates **no** node of this build;
2. touches the nodes **this entry** made in its last build, so Gatsby deletes none of them. The entry records their
   ids in Gatsby's cache (`exponential-nodes:<source key>:<parentId>`) after every successful build. Nodes of another
   entry of the same type are left to that entry's own run. A caller without Gatsby's cache (`args.cache` missing)
   has no record, so every node of the type is touched instead;
3. calls `reporter.panicOnBuild(message, error)`: `gatsby build` exits with an error, your host keeps the last
   deploy; `gatsby develop` reports it and serves the old nodes.

The message names the parent, the number of nodes kept, and the reason (the error's message).

The same happens when a content of the walk reads a field name Gatsby or the plugin reserves (`parent`,
`children`, `internal`, `fields`, `contentId`, `locationId`): every content is checked before the first node is
created, so a bad selection creates nothing, keeps the last build and fails the build through `panicOnBuild` with
the alias to use. An aborted walk (the `signal` option) is a failed walk too.

## Not covered

- A content without a location is skipped with a warning; the build goes on.
- Content the build's user may not read is not an error: the server leaves it out, and its node is deleted.

## Recovering

| Reason | Do |
|---|---|
| a CMS outage, a deploy of the CMS | build again later; for builds during CMS deploys, a client with more retries |
| a changed tree (`came twice`) | build again |
| complexity, validation | fix the selection or `pageSize` |
| `more than N pages` | raise `maxPages` |
| rights | see [authentication.md](authentication.md) |
