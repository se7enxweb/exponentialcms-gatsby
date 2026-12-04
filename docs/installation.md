# Installation

**What this is.** How to add `@exponentialcms/gatsby` and its peers with each package manager, which versions work
together, and what the package contains. **When to use it.** Setting up a site, or upgrading Gatsby or Node.

Quick example:

```bash
npm install @exponentialcms/client @exponentialcms/query @exponentialcms/gatsby
```

## Package managers

| Tool | Command |
|---|---|
| npm | `npm install @exponentialcms/client @exponentialcms/query @exponentialcms/gatsby` |
| pnpm | `pnpm add @exponentialcms/client @exponentialcms/query @exponentialcms/gatsby` |
| Yarn | `yarn add @exponentialcms/client @exponentialcms/query @exponentialcms/gatsby` |
| Bun | `bun add @exponentialcms/client @exponentialcms/query @exponentialcms/gatsby` |
| Deno | not a Gatsby runtime: Gatsby builds run on Node.js |

With pnpm's strict layout, Gatsby resolves the plugin from your site's `node_modules`, and the plugin resolves its
peers from there too: install all three in the site, as above.

### Before the first npm release

Install the three from GitHub. Each builds itself on install (`prepare`):

```bash
npm install github:se7enxweb/exponentialcms-client github:se7enxweb/exponentialcms-query github:se7enxweb/exponentialcms-gatsby
```

Pin commits for reproducible builds (`github:se7enxweb/exponentialcms-gatsby#<commit>`).

## Versions

| | Supported | Tested in CI |
|---|---|---|
| Node.js | 20, 22, 24 | yes, every push |
| Gatsby | 5.x (an optional peer: the plugin never imports `gatsby`) | no: Gatsby is not installed in CI; the plugin is tested against a stand-in of Gatsby's arguments |
| `@exponentialcms/client` | 1.x | yes |
| `@exponentialcms/query` | 1.x | yes |
| Exponential | 6.0 and later, GraphQL API on | a daily live job against a site; contract tests |
| TypeScript (for your `gatsby-node.ts`) | 5.x | yes |

Gatsby 4 and older are outside the peer range (`^5.0.0`) and not tested.

## What is in the package

| Path | What |
|---|---|
| `gatsby-node.js` | the plugin entry Gatsby loads from the package root (CommonJS; it re-exports `dist/cjs/gatsby-node.js`) |
| `dist/cjs`, `dist/esm` | the build, with types; `import` resolves to ESM, `require` to CommonJS |
| `@exponentialcms/gatsby/gatsby-node` | the same functions by path, for a `gatsby-node` of your own |
| `src`, `docs` | the source and these documents |

The package root is CommonJS (`"type": "commonjs"`) because Gatsby `require`s `gatsby-node.js` from a plugin's root.

## Checking the installation

```bash
node -e "console.log(Object.keys(require('@exponentialcms/gatsby')))"
# [ 'createSchemaCustomization', 'pluginOptionsSchema', 'sourceNodes' ]
```

Then `npx gatsby develop`: a wrong option fails at once with Gatsby's options validation (see
[configuration.md](configuration.md)).
