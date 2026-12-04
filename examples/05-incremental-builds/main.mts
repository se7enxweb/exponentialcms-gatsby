// Incremental builds: unchanged content is touched, changed content created again, removed content deleted by Gatsby.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { sourceNodes, type ExponentialGatsbyOptions } from '@exponentialcms/gatsby';
import { fakeGatsby } from '../_mock/gatsby.mjs';
import { show } from '../_mock/site.mjs';
import { demoTree, treeSite } from '../_mock/tree.mjs';

const items = demoTree();
const gatsby = fakeGatsby(); // one site: its store and cache survive between builds, as .cache/ does
const options = (fetchImpl: typeof fetch): ExponentialGatsbyOptions => ({
  client: createClient({ url: 'https://www.example.com', fetch: fetchImpl }),
  parentId: 89,
  depth: 3,
  selection: 'name',
});

// build 1: everything is new
await sourceNodes(gatsby.args, options(treeSite(items).fetch as typeof fetch));
assert.match(gatsby.infos[0] ?? '', /4 ExponentialContent nodes created, 0 unchanged/);
assert.deepEqual(gatsby.finishBuild(), []);

// build 2: an editor renamed one article and removed another
const changed = items.filter((i) => i.id !== 313).map((i) => (i.id === 312 ? { ...i, name: 'Twelve minutes of mobility', modified: '2026-12-01T09:00:00+00:00' } : i));
await sourceNodes(gatsby.args, options(treeSite(changed).fetch as typeof fetch));
show(gatsby.infos[0]);
assert.match(gatsby.infos[0] ?? '', /1 ExponentialContent nodes created, 2 unchanged/);
assert.equal(gatsby.created[0]?.['name'], 'Twelve minutes of mobility');
const deleted = gatsby.finishBuild();
assert.equal(deleted.length, 1, 'the removed article is deleted by Gatsby: neither created nor touched');
assert.equal([...gatsby.store.values()].some((n) => n['contentId'] === 313), false);
assert.equal(gatsby.store.size, 3);

// incremental: false creates every node again (same ids, so nothing is deleted)
await sourceNodes(gatsby.args, { ...options(treeSite(changed).fetch as typeof fetch), incremental: false });
assert.match(gatsby.infos[0] ?? '', /3 ExponentialContent nodes created, 0 unchanged/);
assert.deepEqual(gatsby.finishBuild(), []);
