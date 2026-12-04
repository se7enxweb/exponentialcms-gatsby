// Field names Gatsby or the plugin reserve are refused in the selection; a GraphQL alias reads them anyway.
import assert from 'node:assert/strict';
import { createClient, type ExponentialClient } from '@exponentialcms/client';
import { sourceNodes } from '@exponentialcms/gatsby';
import { fakeGatsby } from '../_mock/gatsby.mjs';
import { show } from '../_mock/site.mjs';

/** A client whose site answers the walk with one content carrying these extra fields (as the selection asked). */
function answering(fields: Record<string, unknown>): ExponentialClient {
  const body = { data: { children: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [{ id: 312, remoteId: 'r312', modified: null, location: { id: 868 }, urlAlias: 'a', ...fields }] } } };
  return createClient({ url: 'https://www.example.com', fetch: async () => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } }) });
}

// `children` is a field of every content in Exponential, and of every node in Gatsby: refused
await assert.rejects(
  sourceNodes(fakeGatsby().args, { client: answering({ children: { totalCount: 2 } }), parentId: 89, selection: 'children { totalCount }' }),
  (error: Error) => {
    show(error.message);
    return /reserves; use a GraphQL alias \(myChildren: children\)/.test(error.message);
  },
);
// this is thrown from sourceNodes (not panicOnBuild): Gatsby reports it as a plugin error and the build stops

// the alias the message suggests works
const ok = fakeGatsby();
await sourceNodes(ok.args, { client: answering({ myChildren: { totalCount: 2 } }), parentId: 89, selection: 'myChildren: children { totalCount }' });
assert.equal(ok.panics.length, 0);
assert.deepEqual(ok.created[0]?.['myChildren'], { totalCount: 2 });

// every reserved name
for (const name of ['parent', 'children', 'internal', 'fields', 'contentId', 'locationId']) {
  await assert.rejects(sourceNodes(fakeGatsby().args, { client: answering({ [name]: 1 }), parentId: 89, selection: name }), new RegExp(`field named ${name}`));
}

// `id` is not reserved: the content id moves to contentId, the node gets Gatsby's id
const ids = fakeGatsby();
await sourceNodes(ids.args, { client: answering({}), parentId: 89, selection: 'id' });
assert.equal(ids.created[0]?.['contentId'], 312);
assert.notEqual(ids.created[0]?.id, 312);
