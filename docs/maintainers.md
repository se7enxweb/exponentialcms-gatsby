# Maintainer guide

**What this is.** How `@exponentialcms/gatsby` is built, tested, documented and released. **When to use it.** Before
a pull request, and before a release.

Quick example, the full local check that CI runs:

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run check:cjs && npm run docs:check && npm run examples && npm pack --dry-run
```

## Architecture

```text
gatsby-node.js      the entry Gatsby loads from the package root: require('./dist/cjs/gatsby-node.js')
src/
  gatsby-node.ts    sourceNodes, pluginOptionsSchema, createSchemaCustomization and the structural Gatsby types
  index.ts          the public API: re-exports of gatsby-node.ts
test/               unit tests (node:test) with a fake of Gatsby's arguments
contract/           tests against a real site (EXPONENTIAL_CONTRACT_URL)
examples/           runnable examples; _mock/ holds the mock site, the content tree and the Gatsby stand-in
scripts/            build, CJS/ESM package markers, docs and examples tooling
docs/               these documents; api-reference.md is generated
```

Design rules:

- **Never import `gatsby`.** Its objects are typed structurally (`SourceNodesArgsLike` ...), so the package installs
  without Gatsby and tests run without it.
- **Never publish a partial site.** A failed walk creates nothing and touches every node of the type.
- **Never let entries collide.** Node ids include the type, site, siteaccess and language.
- **Keys out of the data layer.** `apiKeyEnv` over `apiKey`.

`sourceNodes`, step by step: type name -> source key (type, site, siteaccess, language) -> warn on `apiKey` -> walk
(`collectChildren` of `@exponentialcms/query`, with `urlAlias` added to the selection; client made from the options
inside the `try`) -> on failure touch the type's nodes and `panicOnBuild` -> otherwise read the previous digests ->
per content: skip without location, node id from the location, fields (reserved names refused), digest, touch or
create -> store digests -> log.

## Build and scripts

| Script | Does |
|---|---|
| `npm run build` | `dist/esm` and `dist/cjs` with types, and their `package.json` type markers |
| `npm run check:cjs` | `require()` of the package root and of `gatsby-node.js` works |
| `npm test` | unit tests |
| `npm run test:contract` | against `EXPONENTIAL_CONTRACT_URL` |
| `npm run docs:api` | regenerates `docs/api-reference.md` from TSDoc |
| `npm run docs:check` | fails on a stale API reference, an export without an example, or an unclosed example fence; compiles every TypeScript block and parses every JavaScript and JSON block of the docs |
| `npm run examples` | compiles `examples/**/*.mts` and runs each example |

The package root is CommonJS, so examples are `.mts` files (ES modules) and import the package by its name, which
resolves to `dist/esm`. Run `npm run build` first. On the shared host, run builds niced, one at a time.

## CI

`ci.yml`: lint, typecheck, test, build, check:cjs, docs:check, examples and `npm pack --dry-run` on Node 20, 22 and 24.
`live.yml`: a daily job against a real Exponential site (maintained with the SDK's other live jobs).

## Documentation rules

Every export has a TSDoc summary and an `@example` with a ` ```ts ` block; write `@` inside examples only in strings
(an unquoted `@word` starts a new tag and the fence check fails). Every page opens with *What this is / When to use
it* and a quick example. A new option gets a row in [configuration.md](configuration.md), a schema entry, a test, and
an example.

## Adding an option

1. Add it to `ExponentialGatsbyOptions` with a TSDoc comment.
2. Add it to `pluginOptionsSchema` (type, default, description). Gatsby's validation is the first line of defence.
3. Pass it to the walk in `sourceNodes`, only when set.
4. If it changes which content a node stands for (like `language`), add it to `sourceKey` so node ids stay unique; that
   changes node ids, so note it in the changelog (a full rebuild follows).
5. Test it, document it, add it to an example.

## A new datatype or field

The plugin is schema-agnostic: fields come from the user's selection and Gatsby infers their types. A new datatype
needs no change here. If a base field should be declared for every site, add it to `createSchemaCustomization` and to
the walk's always-read fields in `@exponentialcms/query`.

## Regenerating from the schema

Nothing is generated from the CMS schema in this package. Sites that want typed `gatsby-node` code can generate types
with `@exponentialcms/codegen` and use them for their GraphQL page queries.

## Known limits worth fixing

- The walk gets no abort signal.
- A reserved field name is thrown (not `panicOnBuild`) and nodes created before it stay for that run.
- A failed walk touches every node of the type, also those of other entries of the same type (safe, but broad).

## Release checklist

A published version is permanent: never move, delete or re-create a tag, never re-publish a version.

1. Pick the version by [upgrading.md](upgrading.md); check existing tags (`git tag -l 'v*' --sort=version:refname`) and
   `npm view @exponentialcms/gatsby versions`.
2. Update `version` and the `CHANGELOG.md` heading in one commit.
3. Clean checkout, `npm ci`, the full check; CI green on `main`.
4. `npm pack` and inspect: `gatsby-node.js`, `dist/`, `src/`, `docs/`, README, LICENSE, CHANGELOG; nothing else.
5. A maintainer tags, publishes and writes the GitHub release.
