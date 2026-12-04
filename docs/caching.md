# Caching

**What this is.** The caches between Exponential and a built Gatsby site: Gatsby's `.cache/` and the plugin's digests,
the CMS's own caches, and the CDN in front of the built site. **When to use it.** Builds are slow, or content looks
stale after a build.

Quick example, starting from nothing (the next build creates every node again):

```bash
npx gatsby clean && npx gatsby build
```

## The layers

| Layer | Holds | Invalidated by |
|---|---|---|
| Exponential (server) | nothing this plugin uses: the walk is an ad-hoc query, never answered from the server's response cache | |
| the plugin's digests, in Gatsby's cache | one content digest per node id, per plugin entry and parent | rewritten every successful build; `gatsby clean` |
| Gatsby's data layer and `.cache/` | the nodes, queries, page data | stale nodes deleted every build; `gatsby clean` |
| `public/` and your CDN | the built pages | a new deploy; your host's cache rules |

## What the plugin caches

With `incremental: true` (the default) and when Gatsby passes a cache (it always does), the plugin stores a map of
node id to content digest under `exponential-digests:<type, site, siteaccess, language>:<parentId>`. In the next
build a node whose digest is the same is **touched**, not created: Gatsby keeps it and skips work for it. Details and
edge cases: [incremental-builds.md](incremental-builds.md).

The plugin does **not** cache the answers of the site: every build reads every content. See
[performance.md](performance.md) for the cost.

## Cache tags and purges

Exponential's answers carry cache tags (`c312 l868 pl556 ...`). They are for front ends that cache per request; a
static site has no per-request cache to purge. When content changes, the static site is rebuilt as a whole (see
[rebuilds-with-webhooks.md](rebuilds-with-webhooks.md)) and the host deploys new files. If your host caches pages at a
CDN, purge it on deploy (most hosts do).

## Stale content after a build

| Symptom | Cause | Fix |
|---|---|---|
| a change is missing after a build | the build ran before the editor published, or no build was started | rebuild; set up a webhook |
| a renamed field keeps its old value | a node was touched although its selection changed (not possible: the digest covers the fields) | if it happens, `gatsby clean` and report it |
| removed content still shown | the page was built by DSG/SSR from an older build's data, or a CDN keeps it | redeploy; purge the CDN |
| everything stale | the build failed (`panicOnBuild`) and the host kept the last deploy | read the build log ([failed-walks.md](failed-walks.md)) |
