# Security

**What this is.** What the plugin protects against, what it publishes, and what remains your job. **When to use
it.** Before the first production build, and when reviewing a `gatsby-config` change.

Quick example, the safe way to give the build a key:

```js
const options = { url: 'https://www.example.com', apiKeyEnv: 'EXPONENTIAL_API_KEY', parentId: 89, selection: 'name' };
```

## What the plugin does for you

| Risk | What the plugin does |
|---|---|
| a key leaking through Gatsby's data layer | reads the key from an environment variable (`apiKeyEnv`); warns when `apiKey` is used |
| a partial site published after a failure | a failed walk creates nothing, keeps the last build's nodes and fails the build |
| content silently deleted by a broken server | the walk refuses repeated cursors, duplicate contents and missing page information |
| a selection that changes the query's structure | the walk's `checkSelection` refuses comments, block strings, unbalanced braces and operations before any request |
| Gatsby internals overwritten by content fields | the reserved names (`parent`, `children`, `internal`, `fields`, `contentId`, `locationId`) are refused |
| two sources overwriting each other | node ids include the type, site, siteaccess and language |

The selection check counts braces; it catches mistakes, not a determined author. The selection is code in your
config: never build it from input.

## What is published

Everything the build reads ends up in static files that anybody can download, including fields your pages do not
show (Gatsby's page data JSON holds what a page **query** asks for). So:

- read anonymously, or with a key whose owner has exactly the public read policies;
- select only the fields you publish;
- never select personal data (author e-mails, internal notes).

## Rich text and HTML

`intro { html }` is HTML made by the server from editors' content. Rendering it with `dangerouslySetInnerHTML`
trusts every editor with script on your site: do not. Select `body { xml }` and render it with `RichText` of
`@exponentialcms/gatsby/react` (the component of `@exponentialcms/react`): it builds React elements from an
allow-list, never an HTML string, and drops unsafe link addresses. Images: `ExpImage` of the same entry renders
nothing for an unsafe address.

## Paths

URL aliases come from editors. Check them before using them as page paths (letters, digits, `/`, `_`, `-`), or fall
back to `/node/<locationId>`. See [pages.md](pages.md).

## Webhooks

A build hook URL starts builds for anybody who knows it. Put a receiver that verifies Exponential's signature in front
of it ([rebuilds-with-webhooks.md](rebuilds-with-webhooks.md)).
