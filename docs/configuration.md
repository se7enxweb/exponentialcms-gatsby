# Configuration reference

**What this is.** Every option of the plugin: its type, default, what Gatsby's validation checks, what the plugin
does with it, and an example. **When to use it.** Whenever you set an option, and when Gatsby refuses your
`gatsby-config`.

Quick example, every option set:

```js
// gatsby-config.js
module.exports = {
  plugins: [{
    resolve: '@exponentialcms/gatsby',
    options: {
      url: 'https://www.example.com',     // or client (exactly one)
      siteaccess: 'site',
      apiKeyEnv: 'EXPONENTIAL_API_KEY',   // the variable's name, never the key
      parentId: 89,                       // required
      selection: 'name ... on ng_article { title }', // required
      classes: ['ng_article'],
      depth: 3,
      language: 'eng-GB',
      pageSize: 50,
      maxPages: 1000,
      sortField: 'PUBLISHED',
      sortOrder: 'DESC',
      typeName: 'ExponentialContent',
      incremental: true,
    },
  }],
};
```

## Options

| Option | Type | Default | Validation | Description |
|---|---|---|---|---|
| `url` | `string` | none | an `http` or `https` URI; exactly one of `url` and `client` | The site (`https://www.example.com`) or its end point. The plugin creates a client with the runtime's `fetch`. |
| `client` | `Pick<ExponentialClient, 'request'>` | none | an object; exactly one of `url` and `client` | A client of yours (retries, middleware, another `fetch`). `siteaccess` and the key options are then ignored for requests (your client has its own). |
| `siteaccess` | `string` | the host's siteaccess | a string | Sent as `X-Siteaccess` by the client the plugin creates; also part of the node ids. |
| `apiKeyEnv` | `string` | none | a variable name (`[A-Za-z_][A-Za-z0-9_]*`); at most one of `apiKeyEnv` and `apiKey` | The **name** of the environment variable holding a personal API key. Read when the build runs; a missing variable fails the build. |
| `apiKey` | `string` | none | `expk_...`; at most one of `apiKey` and `apiKeyEnv` | A key itself. Works, but warns: Gatsby keeps plugin options queryable. Use `apiKeyEnv`. |
| `parentId` | `number` | **required** | an integer of at least 1 | The node whose content becomes nodes (it is not included itself). |
| `selection` | `string` | **required** | a string; checked by the walk before any request | The GraphQL fields of each content. `urlAlias` is added; `id`, `remoteId`, `modified`, `location { id }` are always read. |
| `classes` | `string[]` | all classes | strings | Only content of these class identifiers. |
| `depth` | `number` | `1` | an integer of at least 1 | 1: the children; 2: also their children; and so on. |
| `language` | `string` | the siteaccess's language | a string | Read this translation (`ger-DE`); also part of the node ids. |
| `pageSize` | `number` | `100` | an integer of at least 1 | Contents per request. The server caps a page at `MaxListLimit` (100). |
| `maxPages` | `number` | `10000` | an integer of at least 1 | A walk of more pages fails the build (a safety stop for a runaway walk). |
| `sortField` | `string` | `PATH` | `PATH`, `PUBLISHED`, `MODIFIED`, `SECTION`, `DEPTH`, `CLASS_IDENTIFIER`, `CLASS_NAME`, `PRIORITY`, `NAME`, `NODE_ID` | The order of the walk (and so of node creation). |
| `sortOrder` | `string` | `ASC` | `ASC`, `DESC` | |
| `typeName` | `string` | `ExponentialContent` | starts with an upper-case letter; letters, digits, `_` | The GraphQL type of the nodes (`allExponentialContent`). |
| `incremental` | `boolean` | `true` | a boolean | Touch nodes whose content digest is unchanged instead of creating them again; needs Gatsby's cache. |
| `signal` | `AbortSignal` | none | an object | Stops the walk: passed to every request and checked before each page. An abort is a failed walk (nothing created, this entry's last build kept, `panicOnBuild`). Pass it when you call `sourceNodes` from a `gatsby-node` of your own, e.g. `AbortSignal.timeout(120_000)`; a signal cannot be written into `gatsby-config`. |
| `plugins` | array | | | Allowed because Gatsby adds it to every plugin entry; unused. |

Defaults marked in the schema (`depth`, `pageSize`, `maxPages`, `typeName`, `incremental`) are filled in by Gatsby's
validation; the plugin uses the same defaults when it is called directly (tests, a `gatsby-node` of your own).

## Validation

Gatsby validates the options with `pluginOptionsSchema` before the build and stops with a message naming the option:

| Mistake | Gatsby says (in substance) |
|---|---|
| no `parentId` or no `selection` | the option is required |
| `url` and `client` both, or neither | exactly one of them must be given |
| `apiKey` and `apiKeyEnv` both | at most one of them |
| `parentId: '89'` | must be a number |
| `sortOrder: 'down'` | must be one of `ASC`, `DESC` |
| `typeName: 'cms-page'` | fails the pattern |
| `apiKey: 'abc'` | fails the pattern (`expk_...`) |

Checks that only happen when the build runs (and fail it through `panicOnBuild`): the variable named by `apiKeyEnv`
is set; the selection passes the walk's check (no comment, no block string, balanced braces, not an operation); the
site answers.

## Examples of single options

```js
// a German siteaccess, as its own type
const german = { resolve: '@exponentialcms/gatsby', options: { url: 'https://www.example.com', siteaccess: 'ger', language: 'ger-DE', parentId: 89, selection: 'name', typeName: 'ExponentialContentDe' } };
```

```js
// articles, newest first, in full pages, with a safety stop at 20 000 contents
const newest = { resolve: '@exponentialcms/gatsby', options: { url: 'https://www.example.com', parentId: 89, depth: 4, classes: ['ng_article'], sortField: 'PUBLISHED', sortOrder: 'DESC', pageSize: 100, maxPages: 200, selection: 'name' } };
```

Note: `maxPages` is a **safety stop**, not a limit: reaching it fails the build. To publish only part of a subtree,
use `classes`, `depth` or another `parentId`.

## A client of your own

`client` replaces `url`, `siteaccess`, `apiKeyEnv` and `apiKey` for requests. Gatsby options are plain values in
`gatsby-config`, so a client object only works where the config is code:

```js
// gatsby-config.js
const { createClient, apiKey } = require('@exponentialcms/client');

const client = createClient({
  url: 'https://www.example.com',
  siteaccess: 'site',
  auth: apiKey(process.env.EXPONENTIAL_API_KEY),
  retry: { attempts: 5, baseDelayMs: 500, maxDelayMs: 8000 },
  timeoutMs: 60000,
});

module.exports = { plugins: [{ resolve: '@exponentialcms/gatsby', options: { client, siteaccess: 'site', parentId: 89, selection: 'name' } }] };
```

Pass `siteaccess` (and `language`) here too when you use several entries: they go into the node ids. With a client
the site part of the ids is the client's `endpoint`.

## Environment variables

The plugin reads exactly one: the one `apiKeyEnv` names. Everything else is in the options.
