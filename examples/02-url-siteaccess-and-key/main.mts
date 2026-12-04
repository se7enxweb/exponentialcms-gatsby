// The url option: the plugin makes its own client, with the siteaccess and the API key from an environment variable.
import assert from 'node:assert/strict';
import { sourceNodes } from '@exponentialcms/gatsby';
import { fakeGatsby } from '../_mock/gatsby.mjs';
import { show } from '../_mock/site.mjs';
import { treeSite } from '../_mock/tree.mjs';

const site = treeSite(undefined, { requireKey: 'expk_7_build' });
// The plugin's own client uses the runtime's fetch; the example points it at the mock.
globalThis.fetch = site.fetch as typeof fetch;
process.env['EXPONENTIAL_API_KEY'] = 'expk_7_build';

const gatsby = fakeGatsby();
await sourceNodes(gatsby.args, { url: 'https://www.example.com', siteaccess: 'site', apiKeyEnv: 'EXPONENTIAL_API_KEY', parentId: 89, selection: 'name' });
assert.equal(gatsby.panics.length, 0);
assert.equal(gatsby.created.length, 3); // depth 1: the three children of node 89
const sent = site.requests[0]?.headers;
assert.equal(sent?.get('Authorization'), 'Bearer expk_7_build');
assert.equal(sent?.get('X-Siteaccess'), 'site');
assert.equal(site.requests[0]?.url.href, 'https://www.example.com/api/graphql');

// A missing variable fails the build through panicOnBuild, and keeps the nodes of the last build.
delete process.env['EXPONENTIAL_API_KEY'];
const again = fakeGatsby();
await sourceNodes(again.args, { url: 'https://www.example.com', apiKeyEnv: 'EXPONENTIAL_API_KEY', parentId: 89, selection: 'name' });
show(again.panics[0]);
assert.match(again.panics[0] ?? '', /The environment variable EXPONENTIAL_API_KEY is not set/);

// The key itself as an option works, but warns: Gatsby keeps plugin options where page queries can read them.
const warned = fakeGatsby();
await sourceNodes(warned.args, { url: 'https://www.example.com', apiKey: 'expk_7_build', parentId: 89, selection: 'name' });
show(warned.warnings[0]);
assert.match(warned.warnings[0] ?? '', /use apiKeyEnv instead/);
assert.equal(warned.created.length, 3);

// client and url together are refused
const both = fakeGatsby();
await sourceNodes(both.args, { url: 'https://www.example.com', client: { request: async () => ({}) as never }, parentId: 89, selection: 'name' });
assert.match(both.panics[0] ?? '', /a client or a url, not both/);
