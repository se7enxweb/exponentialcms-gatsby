# SSG, DSG, SSR and the edge

**What this is.** How sourced Exponential content reaches pages in each of Gatsby's rendering modes, and what this
plugin does and does not do at run time. **When to use it.** Choosing a rendering mode for a page that shows CMS
content.

Quick example, a page built at build time (SSG) from a node:

```graphql
query Article($id: String!) { exponentialContent(id: { eq: $id }) { name title intro { html } } }
```

## The one rule

The plugin runs **only while Gatsby sources nodes**, during `gatsby build` and `gatsby develop`. Every rendering mode
reads the data layer of the build. Content published after the build appears only after the next build.

## Modes

| Mode | When the page is rendered | Content it shows | Use for |
|---|---|---|---|
| SSG (default) | at build time | the build's nodes | everything that may wait for a rebuild |
| DSG (`defer: true` in `createPage`) | on the first request after a deploy, then cached | the build's nodes (Gatsby keeps the data layer of the build) | large sites: build the important pages, defer the long tail |
| SSR (`getServerData` in a page) | on every request | whatever `getServerData` fetches: ask the site directly with `@exponentialcms/client` | per-visitor or live content |

DSG does not fetch fresh content: it renders later, from the same data. For fresh content on a page, use SSR with the
client, or rebuild.

```ts
// src/pages/latest.tsx: SSR with the client (the plugin is not involved)
import { createClient } from '@exponentialcms/client';

const cms = createClient({ url: 'https://www.example.com', siteaccess: 'site' });

export async function getServerData(): Promise<{ props: { names: string[] }; headers: Record<string, string> }> {
  const data = await cms.request<{ children: { nodes: { name: string }[] } }>(
    '{ children(parentId: 89, sortField: PUBLISHED, sortOrder: DESC, limit: 5) { nodes { name } } }',
  );
  return { props: { names: data.children.nodes.map((n) => n.name) }, headers: { 'Cache-Control': 'public, max-age=60' } };
}
```

## Previews of drafts

The plugin reads published content only. Showing editors drafts needs a request-time route (SSR with
`preview(token:)`, see `@exponentialcms/client`'s preview helpers) or Gatsby's own preview infrastructure with a
separate build; neither is part of this plugin.

## The edge

There is no edge sourcing: Gatsby sources nodes in Node.js during a build. Edge functions of your host can serve the
built pages, and can run SSR code that uses `@exponentialcms/client` (which runs on edge runtimes), but they never run
this plugin.
