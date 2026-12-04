/** sourceNodes against a real Exponential: EXPONENTIAL_CONTRACT_URL (a demo or test site, read only). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createClient } from '@exponentialcms/client';
import { sourceNodes, type GatsbyNodeInput } from '../src/index.js';

const url = process.env['EXPONENTIAL_CONTRACT_URL'];

test('sourceNodes creates nodes for the children of the root of the siteaccess', { skip: url ? false : 'EXPONENTIAL_CONTRACT_URL is not set' }, async () => {
  const client = createClient({ url: url ?? '' });
  const root = await client.request<{ siteaccess: { rootNodeId: number } }>('{ siteaccess { rootNodeId } }');
  const created: GatsbyNodeInput[] = [];
  const panics: string[] = [];
  await sourceNodes(
    {
      actions: { createNode: (node) => void created.push(node), touchNode: () => undefined },
      createNodeId: (input) => input,
      createContentDigest: (input) => createHash('md5').update(JSON.stringify(input)).digest('hex'),
      reporter: { info: () => undefined, warn: () => undefined, panicOnBuild: (message) => void panics.push(message) },
    },
    { url: url ?? '', parentId: root.siteaccess.rootNodeId, selection: 'name', pageSize: 5 },
  );
  assert.deepEqual(panics, []);
  assert.ok(created.length > 0, 'the root has children');
  for (const node of created) {
    assert.ok(node.id.startsWith("exponential-") && node.id.endsWith(`-${String(node["locationId"])}`), node.id);
    assert.equal(typeof node['contentId'], 'number');
    assert.equal(typeof node['name'], 'string');
    assert.equal(node.internal.type, 'ExponentialContent');
  }
});
