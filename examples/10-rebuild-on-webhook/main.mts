// Rebuild the site when content changes: a signed webhook from Exponential triggers the host's build hook.
import assert from 'node:assert/strict';
import { createWebhookReceiver, signWebhook, webhookResponse } from '@exponentialcms/client';
import { show } from '../_mock/site.mjs';

const secret = 'the-signing-secret';
const builds: string[] = [];
// Your host's build hook (Netlify, Vercel, Gatsby Cloud, a CI workflow): here a stand-in that records the calls.
const triggerBuild = async (reason: string): Promise<void> => void builds.push(reason);

const receive = createWebhookReceiver({
  secret,
  // the plugin has no cache to purge between builds: every event that changes content starts a build
  invalidate: async (_tags, event) => triggerBuild(`${event.event} of object ${event.objectId ?? '-'}`),
});
async function POST(incoming: Request): Promise<Response> {
  return webhookResponse(await receive(incoming));
}

async function delivery(event: Record<string, unknown>, id: string): Promise<Request> {
  const body = JSON.stringify({ data: { contentEvent: { id, time: '2026-12-04T10:00:00Z', ...event } }, extensions: { schema: 'exp-graphql-webhook/1', webhook: 'gatsby', delivery: id, attempt: 1 } });
  const timestamp = String(Math.floor(Date.now() / 1000));
  return new Request('https://hooks.example.com/exponential', {
    method: 'POST',
    body,
    headers: { 'X-Exponential-Timestamp': timestamp, 'X-Exponential-Signature': await signWebhook(secret, timestamp, body), 'X-Exponential-Delivery': id },
  });
}

assert.equal((await POST(await delivery({ event: 'publish', objectId: 312, nodeIds: [868] }, 'd1'))).status, 204);
assert.equal((await POST(await delivery({ event: 'publish', objectId: 312, nodeIds: [868] }, 'd1'))).status, 200, 'a retried delivery starts no second build');
assert.equal((await POST(new Request('https://hooks.example.com/exponential', { method: 'POST', body: '{}' }))).status, 401);
show(builds);
assert.deepEqual(builds, ['publish of object 312']);
