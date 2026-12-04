# 02: url, siteaccess and the API key

**Shows:** the options `url`, `siteaccess`, `apiKeyEnv` and `apiKey`; how the plugin makes its own client; what
happens when the variable is missing, when the key is given directly, and when `client` and `url` are both set.

```bash
npm run build && npm run examples -- 02
```

| Option | What the plugin does |
|---|---|
| `url` (+ `siteaccess`) | `createClient({ url, siteaccess })` with the runtime's `fetch` and the client's defaults |
| `apiKeyEnv: 'EXPONENTIAL_API_KEY'` | reads the variable when the build runs; `panicOnBuild` when it is not set |
| `apiKey: 'expk_...'` | works, but warns: Gatsby stores plugin options in its data layer (`allSitePlugin { nodes { pluginOptions } }`) and in `.cache/` |
| `client` and `url` | refused (`panicOnBuild`); the options schema refuses it before the build already |

Use `apiKeyEnv`, and give the build an API key with `graphql:read` only.
