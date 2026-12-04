// The plugin in one build: every content below node 89 becomes an ExponentialContent node.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { sourceNodes } from '@exponentialcms/gatsby';
import { fakeGatsby } from '../_mock/gatsby.mjs';
import { show } from '../_mock/site.mjs';
import { treeSite } from '../_mock/tree.mjs';

const site = treeSite();
const gatsby = fakeGatsby();
// In gatsby-config you give `url`; here a client with the mock's fetch stands in for the site.
const client = createClient({ url: 'https://www.example.com', siteaccess: 'site', fetch: site.fetch });

await sourceNodes(gatsby.args, {
  client,
  parentId: 89,
  depth: 3,
  classes: ['ng_article'],
  selection: 'name ... on ng_article { title intro { html } }',
});

show(gatsby.infos[0]);
assert.equal(gatsby.created.length, 3);
const first = gatsby.created[0];
assert.ok(first);
show(first);
assert.equal(first.internal.type, 'ExponentialContent');
assert.equal(first['contentId'], 312);
assert.equal(first['locationId'], 868);
assert.equal(first['urlAlias'], 'fitness/ten-minutes-of-mobility');
assert.equal(first['remoteId'], 'remote-312');
assert.equal(first['name'], 'Ten minutes of mobility');
assert.deepEqual(first['intro'], { html: '<p>Start the day loose.</p>' });
assert.equal(first.parent, null);
assert.deepEqual(first.children, []);
assert.match(gatsby.infos[0] ?? '', /3 ExponentialContent nodes created, 0 unchanged/);

// the walk asked for the selection plus urlAlias, page by page, in path order
assert.match(site.requests[0]?.query ?? '', /name \.\.\. on ng_article \{ title intro \{ html \} \} urlAlias/);
assert.equal(site.requests[0]?.variables?.['sortField'], 'PATH');
assert.equal(site.requests[0]?.headers.get('X-Siteaccess'), 'site');
