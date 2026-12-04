// Several plugin entries: other siteaccesses, languages or types never create or touch each other's nodes.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { sourceNodes } from '@exponentialcms/gatsby';
import { fakeGatsby } from '../_mock/gatsby.mjs';
import { show } from '../_mock/site.mjs';
import { treeSite } from '../_mock/tree.mjs';

const gatsby = fakeGatsby();
const site = treeSite();
const english = createClient({ url: 'https://www.example.com', siteaccess: 'site', fetch: site.fetch });
const german = createClient({ url: 'https://www.example.com', siteaccess: 'ger', fetch: site.fetch });

// two entries of one type: English and German content side by side
await sourceNodes(gatsby.args, { client: english, siteaccess: 'site', parentId: 89, selection: 'name language' });
await sourceNodes(gatsby.args, { client: german, siteaccess: 'ger', language: 'ger-DE', parentId: 89, selection: 'name language' });
assert.equal(gatsby.created.length, 6);
assert.equal(new Set(gatsby.created.map((n) => n.id)).size, 6, 'same location, other siteaccess and language: another node id');
const mobility = gatsby.created.filter((n) => n['contentId'] === 312).map((n) => n['name']);
show(mobility);
assert.deepEqual(mobility, ['Ten minutes of mobility', 'Zehn Minuten Mobilität']);

// a separate type per entry keeps queries apart: allExponentialContent and allCmsRecipe
await sourceNodes(gatsby.args, { client: english, parentId: 870, selection: 'name', typeName: 'CmsRecipe' });
assert.equal(gatsby.created.at(-1)?.internal.type, 'CmsRecipe');
assert.equal(gatsby.finishBuild().length, 0);

// a failed walk of one entry keeps that entry's last build and leaves the other entry's nodes to the other entry
gatsby.finishBuild();
await sourceNodes(gatsby.args, { client: english, siteaccess: 'site', parentId: 89, selection: 'name language' });
await sourceNodes(gatsby.args, { client: german, siteaccess: 'ger', language: 'ger-DE', parentId: 89, selection: 'name language' });
const germanIds = new Set(gatsby.created.slice(3).map((n) => n.id));
gatsby.finishBuild();
const broken = createClient({ url: 'https://www.example.com', siteaccess: 'site', fetch: async () => new Response('down', { status: 500 }), retry: false });
await sourceNodes(gatsby.args, { client: broken, siteaccess: 'site', parentId: 89, selection: 'name language' });
assert.equal(gatsby.touched.length, 3, 'the English nodes of the last build');
assert.ok(gatsby.touched.every((id) => !germanIds.has(id)), 'never the German entry\'s nodes');
await sourceNodes(gatsby.args, { client: german, siteaccess: 'ger', language: 'ger-DE', parentId: 89, selection: 'name language' });
assert.deepEqual(gatsby.finishBuild(), [], 'each entry kept its own nodes');
