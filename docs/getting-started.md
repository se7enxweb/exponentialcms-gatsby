# Getting started

**What this is.** A guided first hour with `@exponentialcms/gatsby`: from a Gatsby 5 site to pages built from
Exponential content. **When to use it.** You know Gatsby and have an Exponential site (or want to try the examples
first). Stop at any step once you have what you need.

Quick example, the plugin entry:

```js
// gatsby-config.js
module.exports = {
  plugins: [{
    resolve: '@exponentialcms/gatsby',
    options: { url: 'https://www.example.com', siteaccess: 'site', parentId: 89, depth: 3, classes: ['ng_article'], selection: 'name' },
  }],
};
```

## Before you start

| You need | Why | Check |
|---|---|---|
| Gatsby 5 on Node.js 20 or later | the plugin is a Gatsby 5 source plugin | `npx gatsby --version` |
| an Exponential 6 site with the GraphQL API on | the plugin reads `/api/graphql` | `curl -s https://<host>/api/graphql -H 'Content-Type: application/json' -d '{"query":"{siteaccess{name}}"}'` |
| the node id of the section to publish | `parentId` | the administration shows it on the node's page (Details) |
| (optional) a personal API key with `graphql:read` | content the role *Anonymous* may not read | My account > API access |

## Step 1: install

```bash
npm install @exponentialcms/client @exponentialcms/query @exponentialcms/gatsby
```

`@exponentialcms/client` and `@exponentialcms/query` are peers: you install them once, the plugin uses yours. Other
tools and pre-release installs: [installation.md](installation.md).

## Step 2: add the plugin

```js
// gatsby-config.js
module.exports = {
  plugins: [
    {
      resolve: '@exponentialcms/gatsby',
      options: {
        url: 'https://www.example.com',
        siteaccess: 'site',
        parentId: 89,            // the node the content is below
        depth: 3,                // its children, their children, and theirs
        classes: ['ng_article'], // only articles
        selection: 'name ... on ng_article { title intro { html } }',
      },
    },
  ],
};
```

`selection` is GraphQL: the fields of each content. Fields of a content class go into an inline fragment
(`... on ng_article { ... }`). `id`, `remoteId`, `modified`, `location { id }` and `urlAlias` are always read.

## Step 3: look at the data

```bash
npx gatsby develop
```

Open GraphiQL (`http://localhost:8000/___graphql`) and run:

```graphql
{
  allExponentialContent(sort: { modified: DESC }) {
    nodes { id contentId locationId urlAlias modified name title intro { html } }
  }
}
```

The console shows `exponential: 12 ExponentialContent nodes created, 0 unchanged`.

## Step 4: make pages

```ts
// gatsby-node.ts
import type { GatsbyNode } from 'gatsby';

interface Data {
  allExponentialContent: { nodes: { id: string; urlAlias: string | null }[] };
}

export const createPages: GatsbyNode['createPages'] = async ({ graphql, actions }) => {
  const { data } = await graphql<Data>(`{ allExponentialContent { nodes { id urlAlias } } }`);
  for (const node of data?.allExponentialContent.nodes ?? []) {
    if (!node.urlAlias || !/^[a-z0-9/_-]+$/i.test(node.urlAlias)) continue; // safe paths only
    actions.createPage({ path: `/${node.urlAlias}/`, component: `${process.cwd()}/src/templates/article.tsx`, context: { id: node.id } });
  }
};
```

And the template queries its node by `id`:

```graphql
query Article($id: String!) {
  exponentialContent(id: { eq: $id }) { name title intro { html } modified(formatString: "D MMMM YYYY") }
}
```

More in [pages.md](pages.md).

## Step 5: protected content (optional)

```js
const options = { url: 'https://www.example.com', apiKeyEnv: 'EXPONENTIAL_API_KEY', parentId: 89, selection: 'name' };
```

and set `EXPONENTIAL_API_KEY` in the build's environment. Never `apiKey: 'expk_...'` in the config: see
[authentication.md](authentication.md).

## Step 6: rebuild when content changes

Gatsby builds once; new content appears with the next build. Start builds from Exponential's webhooks:
[rebuilds-with-webhooks.md](rebuilds-with-webhooks.md).

## Where next

| You want to | Read |
|---|---|
| know every option | [configuration.md](configuration.md) |
| understand what happens in `sourceNodes` | [source-plugin.md](source-plugin.md) |
| several languages or siteaccesses | [i18n.md](i18n.md) |
| faster builds | [performance.md](performance.md), [incremental-builds.md](incremental-builds.md) |
| tests for your gatsby-node | [testing.md](testing.md) |
