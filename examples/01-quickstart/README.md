# 01: Quick start

**Shows:** `sourceNodes()` creating one `ExponentialContent` node per content location, with `contentId`,
`locationId`, `remoteId`, `modified`, `urlAlias` and the fields of your `selection`.

```bash
npm run build && npm run examples -- 01
```

In a real site you do not call `sourceNodes` yourself: Gatsby does, for the plugin entry in `gatsby-config`:

```js
module.exports = {
  plugins: [{
    resolve: '@exponentialcms/gatsby',
    options: { url: 'https://www.example.com', siteaccess: 'site', parentId: 89, depth: 3, classes: ['ng_article'],
               selection: 'name ... on ng_article { title intro { html } }' },
  }],
};
```

The example passes a `client` instead of `url` so it can read from the mock site. The fake Gatsby of
[`_mock/gatsby.mts`](../_mock/gatsby.mts) records what the plugin creates.
