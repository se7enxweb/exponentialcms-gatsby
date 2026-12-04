# 03: The options schema

**Shows:** `pluginOptionsSchema()`, `JoiLike`, `JoiSchemaLike`: every option, its default, the required ones, the
allowed values and the rules between options.

```bash
npm run build && npm run examples -- 03
```

Gatsby calls `pluginOptionsSchema({ Joi })` with its own Joi before the build and refuses a `gatsby-config` that does
not fit, with a message naming the option. The example passes a stand-in that records the declarations instead
([`_mock/gatsby.mts`](../_mock/gatsby.mts), `recordingJoi`), so it runs without Gatsby.

The full table of options is in [docs/configuration.md](../../docs/configuration.md).
