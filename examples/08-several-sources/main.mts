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
