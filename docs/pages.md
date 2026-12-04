# Pages from nodes (deep dive)

**What this is.** Turning the plugin's nodes into pages: paths from URL aliases, templates, rich text, images and
deferred pages. **When to use it.** Writing `createPages` and templates.

Quick example:

```ts
// gatsby-node.ts
import type { GatsbyNode } from 'gatsby';

interface AllContent {
  allExponentialContent: { nodes: { id: string; urlAlias: string | null; locationId: number }[] };
}

export const createPages: GatsbyNode['createPages'] = async ({ graphql, actions, reporter }) => {
  const result = await graphql<AllContent>(`{ allExponentialContent { nodes { id urlAlias locationId } } }`);
  if (result.errors) return reporter.panicOnBuild('createPages: the query failed');
  for (const node of result.data?.allExponentialContent.nodes ?? []) {
    const alias = node.urlAlias ?? '';
    const path = /^[A-Za-z0-9/_-]+$/.test(alias) ? `/${alias}/` : `/node/${node.locationId}/`;
    actions.createPage({ path, component: `${process.cwd()}/src/templates/content.tsx`, context: { id: node.id } });
  }
};
```

## Paths

URL aliases come from editors and may hold spaces, umlauts or characters a path should not: allow a safe set, and
fall back to `/node/<locationId>/` (stable, unique per location). URL-encode instead if your host serves such paths.
With several languages, prefix (`/de/...`); see [i18n.md](i18n.md).

## Templates

```tsx
// src/templates/content.tsx
import { graphql, type PageProps } from 'gatsby';

interface Data {
  exponentialContent: { name: string; title?: string; intro?: { html: string } | null; modified: string } | null;
}

export default function Content({ data }: PageProps<Data>) {
  const content = data.exponentialContent;
  if (!content) return null;
  return (
    <article>
      <h1>{content.title ?? content.name}</h1>
      <p>{content.modified}</p>
    </article>
  );
}

export const query = graphql`
  query Content($id: String!) {
    exponentialContent(id: { eq: $id }) { name title intro { html } modified(formatString: "D MMMM YYYY") }
  }
`;
```

## Rich text

| Select | Render with | Notes |
|---|---|---|
| `intro { html }` | `dangerouslySetInnerHTML` | server HTML; trusts editors |
| `body { xml }` | `@exponentialcms/react`'s `RichText` | builds React elements, allow-list, safe links; resolve internal links to your paths |
| `intro { text }` / `excerpt(length:)` | as text | teasers, meta descriptions |

## Images

Select the aliases you render: `image { alt variations(aliases: ["small", "large"]) { alias url width height } }`.
Render them with `<img>` (`srcset` from the variations) or `@exponentialcms/react`'s image component, which refuses
unsafe addresses. Images stay on the CMS (or its CDN); the plugin downloads nothing.

## Deferred pages

Large sites can build the important pages and defer the rest (`defer: true` in `createPage`): Gatsby renders them on
first request from the build's data layer. See [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md).
