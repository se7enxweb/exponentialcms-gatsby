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
| `body { xml links { urlId nodeId objectId href anchor } }` | `RichText` of `@exponentialcms/gatsby/react` | builds React elements (no HTML string), safe links; `links` (Exponential 6.0.15 or later) gives the server's addresses of links into the site, `resolveLink` your own paths |
| `intro { text }` / `excerpt(length:)` | as text | teasers, meta descriptions |

Do not render the server's `html` of a field with `dangerouslySetInnerHTML`: it is whatever editors wrote, and a
page that inserts it trusts every editor with script on your site. `RichText` renders the same field from its XML
without that trust.

```tsx
import { ExpImage, RichText, type ImageValue } from '@exponentialcms/gatsby/react';

interface Props {
  data: { exponentialContent: { name: string; body: { xml: string | null } | null; image: ImageValue | null } };
}

export default function ContentTemplate({ data }: Props) {
  const node = data.exponentialContent;
  return (
    <article>
      <h1>{node.name}</h1>
      <ExpImage image={node.image} alias="large" srcSetAliases={['small', 'large']} sizes="100vw" loading="eager" />
      <RichText xml={node.body?.xml} headingOffset={1} resolveLink={(l) => (l.nodeId ? `/node/${l.nodeId}/` : undefined)} />
    </article>
  );
}
```

`@exponentialcms/gatsby/react` re-exports `RichText`, `ExpImage` and `safeImageUrl` of `@exponentialcms/react`;
install `@exponentialcms/react` and `@exponentialcms/richtext` next to this package.

## Images

Select the aliases you render: `image { alt variations(aliases: ["small", "large"]) { alias url width height } }`.
Render them with `ExpImage` of `@exponentialcms/gatsby/react`: width and height, a `srcset` of the other aliases by
width, `sizes`, `loading="lazy"` unless `eager`, and nothing for an unsafe address (`javascript:`, `data:`, another
host by `//`). Images stay on the CMS (or its CDN); the plugin downloads nothing.

## Deferred pages

Large sites can build the important pages and defer the rest (`defer: true` in `createPage`): Gatsby renders them on
first request from the build's data layer. See [rendering-ssr-ssg-edge.md](rendering-ssr-ssg-edge.md).
