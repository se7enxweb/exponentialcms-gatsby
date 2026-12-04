// From nodes to pages: what a gatsby-node createPages does with the plugin's nodes.
import assert from 'node:assert/strict';
import { createClient } from '@exponentialcms/client';
import { sourceNodes, type GatsbyNodeInput } from '@exponentialcms/gatsby';
import { fakeGatsby } from '../_mock/gatsby.mjs';
import { show } from '../_mock/site.mjs';
import { treeSite } from '../_mock/tree.mjs';

const gatsby = fakeGatsby();
await sourceNodes(gatsby.args, {
  client: createClient({ url: 'https://www.example.com', fetch: treeSite().fetch }),
  parentId: 89,
  depth: 3,
  classes: ['ng_article'],
  selection: 'name ... on ng_article { title }',
});
gatsby.finishBuild();

/** The page path of a node: its URL alias, or a stable fallback for content without one. */
function pathOf(node: GatsbyNodeInput): string {
  const alias = node['urlAlias'];
  return typeof alias === 'string' && alias !== '' ? `/${alias}` : `/node/${String(node['locationId'])}`;
}

// In gatsby-node: const { data } = await graphql(`{ allExponentialContent { nodes { id urlAlias locationId } } }`);
const pages: { path: string; component: string; context: { id: string } }[] = [];
const createPage = (page: { path: string; component: string; context: { id: string } }): void => void pages.push(page);
for (const node of gatsby.store.values()) {
  createPage({ path: pathOf(node), component: './src/templates/article.tsx', context: { id: node.id } });
}
show(pages.map((p) => p.path));
assert.deepEqual(pages.map((p) => p.path).sort(), ['/fitness/breakfast-that-lasts', '/fitness/recipes/green-lentil-soup', '/fitness/ten-minutes-of-mobility']);
assert.equal(pathOf({ id: 'x', parent: null, children: [], internal: { type: 'ExponentialContent', contentDigest: 'd' }, urlAlias: null, locationId: 5 }), '/node/5');
