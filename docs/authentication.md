# Authentication

**What this is.** How the build signs in to Exponential: anonymously, with a key from an environment variable, or
through a client of your own; and why the key must never be a plugin option. **When to use it.** Before a build
reads anything the role *Anonymous* may not read.

Quick example:

```js
const options = { url: 'https://www.example.com', apiKeyEnv: 'EXPONENTIAL_API_KEY', parentId: 89, selection: 'name' };
```

## The three ways

| Options | The build runs as | Use when |
|---|---|---|
| `url` only | the anonymous user of the siteaccess | the site publishes what visitors see anyway (the usual case) |
| `url` + `apiKeyEnv` | the owner of the key (`graphql:read`) | the content is not readable anonymously, or anonymous requests hit the rate limit |
| `client` | whatever your client sends | you need OAuth, middleware, or a fetch with a proxy |

Prefer anonymous: a static site published from a key shows what the key's owner may read, which is easy to make
wider than intended. If you use a key, give its owner exactly the read policies of the public site.

## `apiKeyEnv`, never `apiKey`

Gatsby keeps the options of every plugin in its data layer. Any page query can read them:

```graphql
{ allSitePlugin { nodes { name pluginOptions } } }
```

and they are written to `.cache/` and, depending on the host, to build logs. A key given as `apiKey` ends up in all of
those. The plugin therefore warns when `apiKey` is used:

```text
exponential: the apiKey plugin option is readable by anyone who can query the site data (allSitePlugin { nodes { pluginOptions } }); use apiKeyEnv instead
```

`apiKeyEnv` holds only the **name** of a variable. The plugin reads the variable when `sourceNodes` runs:

| Situation | Result |
|---|---|
| the variable is set | requests carry `Authorization: Bearer <key>` |
| the variable is missing or empty | the build fails: `The environment variable EXPONENTIAL_API_KEY is not set` |
| the name is not a variable name | Gatsby's validation refuses it |

Set the variable in your host's build settings (Netlify, Vercel, Gatsby Cloud, a CI secret), or in a local `.env`
loaded by `gatsby-config` (never committed).

## The key

- Make it on the site: My account > API access, scope **graphql:read** only. The build never writes.
- Limit it to the siteaccesses the site reads (`--key-siteaccess`).
- The key's owner's policies decide what is published. Check with a query in the playground as that user.
- Rotate it by making a new key, updating the variable, rebuilding, then revoking the old one.

## Rights and what ends up in the site

Everything the build reads is published (it becomes static files). Content the build's user may not read is left
out by the server, exactly as for visitors. Drafts are never read by this plugin: it walks published content.

## Errors

| Symptom | Cause |
|---|---|
| `could not be read completely ... HTTP 401` | the key is wrong, revoked, or lacks `graphql:read` |
| fewer nodes than expected | the build's user may not read everything; no error, the server leaves it out |
| `node 89 cannot be read` | the parent itself is not readable for that user, or not below the siteaccess's root |
