// A walk that cannot reach the end (or is aborted) creates nothing, keeps this entry's last build and fails the build.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { sourceNodes } from '@exponentialcms/gatsby';
import { fakeGatsby } from '../_mock/gatsby.mjs';
import { show } from '../_mock/site.mjs';
import { treeSite } from '../_mock/tree.mjs';

const gatsby = fakeGatsby();
const options = { parentId: 89, depth: 3, selection: 'name', pageSize: 2 };

// a good first build
await sourceNodes(gatsby.args, { ...options, client: createClient({ url: 'https://www.example.com', fetch: treeSite().fetch }) });
gatsby.finishBuild();
assert.equal(gatsby.store.size, 4);

// build 2: the site fails after the first page (503 on every retry)
const failing = treeSite(undefined, { failFromRequest: 2 });
await sourceNodes(gatsby.args, { ...options, client: createClient({ url: 'https://www.example.com', fetch: failing.fetch, retry: { attempts: 2, baseDelayMs: 1 } }) });
show(gatsby.panics[0]);
assert.equal(gatsby.created.length, 0, 'nothing of the partial walk is created');
assert.equal(gatsby.touched.length, 4, 'every node of the last build is touched');
assert.match(gatsby.panics[0] ?? '', /could not be read completely; 4 nodes of the last build were kept/);
assert.deepEqual(gatsby.finishBuild(), [], 'so Gatsby deletes none of them');
assert.equal(gatsby.store.size, 4);

// a server that repeats a cursor is caught the same way
await sourceNodes(gatsby.args, { ...options, pageSize: 1, client: createClient({ url: 'https://www.example.com', fetch: treeSite(undefined, { repeatCursorOnPage: 2 }).fetch }) });
assert.match(gatsby.panics[0] ?? '', /repeated the cursor/);
gatsby.finishBuild();

// a selection the walk refuses (a comment could hide a brace) fails before any request
const site = treeSite();
await sourceNodes(gatsby.args, { ...options, selection: 'name # }', client: createClient({ url: 'https://www.example.com', fetch: site.fetch }) });
assert.match(gatsby.panics[0] ?? '', /comment/);
assert.equal(site.requests.length, 0);
gatsby.finishBuild();

// an aborted walk is a failed walk: the signal reaches the request in flight, the last build is kept
const controller = new AbortController();
controller.abort(new Error('the build was cancelled'));
const aborted = treeSite();
await sourceNodes(gatsby.args, { ...options, signal: controller.signal, client: createClient({ url: 'https://www.example.com', fetch: aborted.fetch }) });
assert.equal(aborted.requests.length, 0, 'no request after the abort');
assert.equal(gatsby.created.length, 0);
assert.match(gatsby.panics[0] ?? '', /4 nodes of the last build were kept\. the build was cancelled/);
assert.deepEqual(gatsby.finishBuild(), []);
