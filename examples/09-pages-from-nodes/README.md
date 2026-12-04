# 09: Pages from nodes

**Shows:** `GatsbyNodeInput` and how a `createPages` turns the plugin's nodes into pages by their URL alias.

```bash
npm run build && npm run examples -- 09
```

In a site, the same code lives in `gatsby-node.ts`:

```ts
import type { GatsbyNode } from 'gatsby';

interface AllContent {
  allExponentialContent: { nodes: { id: string; urlAlias: string | null; locationId: number }[] };
}

export const createPages: GatsbyNode['createPages'] = async ({ graphql, actions }) => {
  const { data } = await graphql<AllContent>(`{ allExponentialContent { nodes { id urlAlias locationId } } }`);
  for (const node of data?.allExponentialContent.nodes ?? []) {
    actions.createPage({
      path: node.urlAlias ? `/${node.urlAlias}` : `/node/${node.locationId}`,
      component: `${process.cwd()}/src/templates/article.tsx`,
      context: { id: node.id },
    });
  }
};
```

See [docs/pages.md](../../docs/pages.md) for templates, DSG and SSR.
