# Glossary

**What this is.** The terms these documents use, each with one meaning. The same glossary is in every
`@exponentialcms/*` package, so a word means the same thing in all of them. **When to use it.** Whenever a word in
another page could mean two things.

Quick example of the terms in one sentence: *an anonymous **query** in the **siteaccess** `site` reads the **content
object** at the **location** with the **URL alias** `about`, and the answer's **cache tags** (`c58 l60`) let a
**webhook** purge it when an editor **publishes** a new **version**.*

| Term | Meaning |
|---|---|
| **alias (image)** | a named size of an image (`small`, `medium`, `large`), made by the server from the original; `variations(aliases:)` asks for several |
| **allowPartial** | a request option of `@exponentialcms/client`: return data together with errors instead of throwing |
| **anonymous** | the user a request without credentials runs as; reads what the role *Anonymous* allows |
| **API key** (personal) | `expk_<id>_<secret>`, made on My account > API access, with scopes; for servers and build steps, never browsers |
| **at least once** | the delivery promise of webhooks: an event may arrive twice; de-duplicate by `X-Exponential-Delivery` |
| **attribute** | a field of a content class (`title`, `image`); "field" in GraphQL terms |
| **build hook** | a URL of your host (Netlify, Vercel, Gatsby Cloud, a CI workflow) that starts a new build when called |
| **cache state** | `X-GraphQL-Cache`: `HIT`, `MISS` or `BYPASS` of the server's response cache |
| **cache tag** | a purge name of something an answer shows (`c312`, `l868`, `pl556`, `ez-all`), sent in `X-Exponential-Cache-Tags` |
| **CDN tag header** | the header a CDN purges by: `Cache-Tag` (Cloudflare), `Surrogate-Key` (Fastly), `Netlify-Cache-Tag`, `Edge-Cache-Tag` (Akamai) |
| **class identifier** | the machine name of a content class (`ng_article`, `folder`) |
| **client** | an `ExponentialClient`: one site and siteaccess, with its credentials and options |
| **codegen** | `@exponentialcms/codegen`: generates TypeScript types from the classes of a siteaccess |
| **content class** | the definition of a kind of content: its attributes and their datatypes; one GraphQL type each |
| **content digest** | Gatsby's hash of a node's fields (`internal.contentDigest`); the plugin compares digests to touch unchanged nodes |
| **content object** | one piece of content of one class, with an `id` and a `remoteId` |
| **ContentEvent** | one event of the journal as webhooks and subscriptions deliver it |
| **createNode / touchNode** | Gatsby actions: a node is created (new or changed) or touched (kept as it is) in every build |
| **cursor** | an opaque position in a list (`first`/`after` pagination) |
| **data layer** | Gatsby's store of nodes, queried with GraphQL by pages at build time |
| **datatype** | the kind of value of an attribute (`ezstring`, `ezimage`, `ezxmltext` ...) |
| **delivery** | one webhook request for one event to one end point; keeps its id over retries |
| **draft** | an unpublished version |
| **DSG** | Deferred Static Generation: Gatsby builds a page on its first request instead of at build time, from the data layer of the build |
| **edge runtime** | a JavaScript runtime close to the visitor without Node APIs: Cloudflare Workers, Vercel and Netlify edge functions, Deno Deploy |
| **end point** | `/api/graphql` of a site (and `/api/graphql/subscribe` for subscriptions); also a configured webhook receiver |
| **event journal** | the server's log of content changes that feeds webhooks and subscriptions |
| **event kind** | the `event` of a ContentEvent: `publish`, `update`, `trash`, `delete`, `move`, `hide`, `reveal`, `mutation`, `clear`, `ping`, or a package kind with a dot |
| **FieldInput** | the input of a field in a mutation: `identifier`, `value` (string format) or `upload`, optional `format` |
| **Gatsby node** | one record of Gatsby's data layer; this plugin makes one per content location (`ExponentialContent`) |
| **incremental build** | a build that reuses Gatsby's `.cache/`; the plugin touches unchanged nodes instead of creating them |
| **introspection** | reading the schema; allowed for signed-in requests by default |
| **language code** | an Exponential locale such as `eng-US`, `ger-DE`, `fre-FR` |
| **location** / **node** | a place of a content object in the tree; has a `nodeId`, a parent and a URL alias |
| **main location** | the one location of an object that is its primary place |
| **middleware** | hooks of the client around each request: `onRequest`, `onResponse`, `onError` |
| **mock** | a fetch function that answers like the server, for tests and the examples (`examples/_mock`) |
| **mutation** | a GraphQL operation that changes content; `POST` only, never retried by default |
| **naming style** | how the schema names types and fields: `identifier`, `pascal` or `map` |
| **OAuth token** | a bearer token issued to a user by the REST interface's OAuth flow |
| **package kind** | an event kind declared by a package (`shop.order.paid`), always with a dot |
| **panicOnBuild** | Gatsby's reporter call that fails `gatsby build` (and only reports in `gatsby develop`) |
| **persisted query** | a query stored on the server and called by name or SHA-256 |
| **plugin entry** | one object in the `plugins` array of `gatsby-config` with `resolve: '@exponentialcms/gatsby'` and its `options` |
| **plugin options** | the `options` of a plugin entry; Gatsby keeps them queryable (`allSitePlugin`), so never put a secret there |
| **policy** | a right of a role (`content/read`, `content/edit` ...), possibly limited |
| **preview token** | a short-lived signed token to read one draft version (`createPreviewToken`, `preview(token:)`) |
| **public read key** | the one key a browser may carry: read-only, named siteaccesses, own rate limit |
| **publish** | make a version the current one; emits `publish` (first) or `update` (later) |
| **remote id** | a stable external id of an object or location |
| **request id** | `X-Request-Id`, 16 hexadecimal digits, the key to the server's logs |
| **request shield** | a server-side guard that may answer with a browser check (`Request-Shield-Challenge`) |
| **response cache** | the server's cache of persisted query answers |
| **revalidation** | purging cached answers when content changes |
| **rich text** | an `ezxmltext` field; `RichText` in GraphQL (`html`, `text`, `xml`) |
| **schema hash** | `X-GraphQL-Schema`, 12 hexadecimal digits; changes when classes or naming change |
| **scope** | what a key may do: `graphql:read`, `graphql:write`, REST scopes |
| **section** | a group of content for policies and design |
| **selection** | the GraphQL fields read for each content, the `selection` option |
| **siteaccess** | one configuration of the installation (a site, a language, the administration); chosen by host, path or `X-Siteaccess` |
| **source plugin** | a Gatsby plugin that creates nodes from an outside source in `sourceNodes` |
| **SSE** | Server-Sent Events, `text/event-stream`; how subscriptions are delivered |
| **SSG** / **SSR** | static site generation (pages built ahead of time) / server-side rendering (pages built per request) |
| **stale node** | a node neither created nor touched in a build; Gatsby deletes it |
| **string format** | the text form of a field value for writing (the CSV import format) |
| **subscription** | a GraphQL operation that streams events |
| **TypedDocument** | a query string that carries its answer and variable types (`gql<Data, Variables>`) |
| **typeName** | the GraphQL type of the plugin's nodes (`ExponentialContent`), queried as `allExponentialContent` |
| **URL alias** | the readable path of a location (`about/company`) |
| **version** | one edit of a content object; numbered from 1 |
| **walk** | the cursor-paged read of every content below a node (`collectChildren` of `@exponentialcms/query`) |
| **webhook** | a signed `POST` from the server to a URL for each event |
