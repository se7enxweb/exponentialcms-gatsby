# Rebuilds on webhooks (deep dive)

**What this is.** Keeping a Gatsby site in step with Exponential: a signed webhook from the CMS, a small receiver that
verifies it, and your host's build hook. **When to use it.** Every production site built with this plugin.

Quick example, the receiver (any route that gets a Web `Request`):

```ts
import { createWebhookReceiver, webhookResponse } from '@exponentialcms/client';

const receive = createWebhookReceiver({
  secret: process.env['EXPONENTIAL_WEBHOOK_SECRET'] ?? 'set-me',
  invalidate: async () => {
    const response = await fetch(process.env['BUILD_HOOK_URL'] ?? 'https://build.invalid', { method: 'POST' });
    if (!response.ok) throw new Error(`build hook: ${response.status}`); // the CMS retries the delivery
  },
});

export async function POST(incoming: Request): Promise<Response> {
  return webhookResponse(await receive(incoming));
}
```

## The pieces

| Piece | Where | Set up with |
|---|---|---|
| a webhook end point | the CMS | `./console exp:graphql:webhooks --add=gatsby --url=<receiver> --events=publish,update,move,hide,reveal,trash,delete --apply` |
| the signing secret | the receiver's environment | shown once by the command above |
| the receiver | a serverless function or a small server | the code above |
| the build hook | your host (Netlify, Vercel, Gatsby Cloud, a CI `workflow_dispatch`) | the host's settings |

Why a receiver and not the build hook directly: the build hook is unauthenticated, and Exponential signs its requests.
The receiver verifies the signature, the timestamp (five minutes), drops repeated deliveries and only then starts a
build.

## Filtering

Rebuild only for content the site shows:

```ts
import { createWebhookReceiver } from '@exponentialcms/client';

const receive = createWebhookReceiver({
  secret: process.env['EXPONENTIAL_WEBHOOK_SECRET'] ?? 'set-me',
  invalidate: async (_tags, event) => {
    if (event.classIdentifier && !['ng_article', 'folder'].includes(event.classIdentifier)) return;
    await fetch(process.env['BUILD_HOOK_URL'] ?? 'https://build.invalid', { method: 'POST' });
  },
});
```

The CMS can filter too: `--classes=ng_article --siteaccess=site` on the end point.

## Many changes at once

Editors publish in bursts, and an import publishes thousands of objects. Most hosts coalesce build-hook calls into
one queued build; if yours does not, debounce in the receiver (remember the last call, skip calls within a minute) and
rely on the next build to pick up everything: each build reads the whole subtree.

## Delivery

Exponential sends each event at least once, retrying non-2xx answers for hours. The receiver answers 204 after the
build hook accepted the call, and throws (500) otherwise, so the CMS retries. A delivery id seen before answers 200
without a second build.
