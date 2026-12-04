import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createSchemaCustomization, pluginOptionsSchema, sourceNodes, type GatsbyNodeInput, type JoiLike, type JoiSchemaLike, type SourceNodesArgsLike } from '../src/index.js';

const page = (nodes: unknown[], next: string | null) => ({ children: { pageInfo: { hasNextPage: next !== null, endCursor: next }, nodes } });
const content = (id: number, extra: Record<string, unknown> = {}) => ({ id, remoteId: `r${id}`, modified: '2026-01-01T00:00:00Z', location: { id: id + 10 }, urlAlias: `a/${id}`, name: `N${id}`, ...extra });

function fakeGatsby(existing: GatsbyNodeInput[] = []) {
  const store = new Map<string, GatsbyNodeInput>(existing.map((n) => [n.id, n]));
  const created: GatsbyNodeInput[] = [];
  const touched: string[] = [];
  const panics: string[] = [];
  const infos: string[] = [];
  const warnings: string[] = [];
  const cacheData = new Map<string, unknown>();
  const args: SourceNodesArgsLike = {
    actions: {
      createNode: (node) => (created.push(node), store.set(node.id, node)),
      touchNode: (node) => void touched.push(node.id),
    },
    createNodeId: (input) => `gid-${input}`,
    createContentDigest: (input) => createHash('md5').update(JSON.stringify(input)).digest('hex'),
    reporter: { info: (m) => void infos.push(m), warn: (m) => void warnings.push(m), panicOnBuild: (m) => void panics.push(m) },
    getNode: (id) => store.get(id),
    getNodesByType: (type) => [...store.values()].filter((n) => n.internal.type === type),
    cache: { get: async (key) => cacheData.get(key), set: async (key, value) => cacheData.set(key, value) },
  };
  return { args, store, created, touched, panics, infos, warnings, cacheData };
}

function clientOf(pages: unknown[]) {
  const calls: Record<string, unknown>[] = [];
  return { calls, request: async <T>(document: string, variables?: Record<string, unknown>) => (calls.push({ document, ...variables }), pages.shift() as T) };
}

test('sourceNodes creates a node per content with ids from the location', async () => {
  const g = fakeGatsby();
  const client = clientOf([page([content(1)], 'c1'), page([content(2), { ...content(3), location: null }], null)]);
  await sourceNodes(g.args, { client, parentId: 89, selection: 'name', classes: ['ng_article'], depth: 2, language: 'eng-GB', pageSize: 2, maxPages: 3, sortField: 'NAME', sortOrder: 'ASC', typeName: 'CmsPage' });
  assert.equal(g.created.length, 2);
  const first = g.created[0];
  assert.equal(first?.id, 'gid-exponential-11');
  assert.equal(first?.['contentId'], 1);
  assert.equal(first?.['locationId'], 11);
  assert.equal(first?.['name'], 'N1');
  assert.equal(first?.['urlAlias'], 'a/1');
  assert.equal(first?.internal.type, 'CmsPage');
  assert.equal(first?.parent, null);
  assert.deepEqual(first?.children, []);
  assert.match(first?.internal.contentDigest ?? '', /^[0-9a-f]{32}$/);
  assert.match(String(client.calls[0]?.['document']), /name urlAlias/);
  assert.deepEqual([client.calls[0]?.['classes'], client.calls[0]?.['depth'], client.calls[0]?.['language'], client.calls[1]?.['after']], [['ng_article'], 2, 'eng-GB', 'c1']);
  assert.match(g.warnings[0] ?? '', /content 3 has no location/);
  assert.match(g.infos[0] ?? '', /2 CmsPage nodes created, 0 unchanged/);
  assert.equal(g.panics.length, 0);
});

test('a failed walk creates nothing, touches every node of the last build and panics', async () => {
  const old: GatsbyNodeInput = { id: 'gid-exponential-11', parent: null, children: [], internal: { type: 'ExponentialContent', contentDigest: 'x' } };
  const other: GatsbyNodeInput = { id: 'other', parent: null, children: [], internal: { type: 'SomethingElse', contentDigest: 'y' } };
  const g = fakeGatsby([old, other]);
  const client = clientOf([page([content(1)], 'c1'), page([content(2)], 'c1')]);
  await sourceNodes(g.args, { client, parentId: 89, selection: 'name' });
  assert.equal(g.created.length, 0);
  assert.deepEqual(g.touched, ['gid-exponential-11']);
  assert.match(g.panics[0] ?? '', /could not be read completely; 1 nodes of the last build were kept\. .*repeated the cursor/);
  const failing = fakeGatsby();
  await sourceNodes(failing.args, { client: { request: async () => Promise.reject(new Error('HTTP 502')) }, parentId: 89, selection: 'name' });
  assert.match(failing.panics[0] ?? '', /HTTP 502/);
  const noClient = fakeGatsby();
  await sourceNodes(noClient.args, { parentId: 89, selection: 'name' });
  assert.match(noClient.panics[0] ?? '', /needs a client or a url/);
});

test('incremental builds touch unchanged nodes and create changed ones', async () => {
  const g = fakeGatsby();
  const run = (nodes: unknown[]) => sourceNodes(g.args, { client: clientOf([page(nodes, null)]), parentId: 89, selection: 'name' });
  await run([content(1), content(2)]);
  assert.equal(g.created.length, 2);
  await run([content(1), content(2, { name: 'changed' })]);
  assert.deepEqual(g.touched, ['gid-exponential-11']);
  assert.equal(g.created.length, 3);
  assert.equal(g.created[2]?.['name'], 'changed');
  const plain = fakeGatsby();
  const again = () => sourceNodes(plain.args, { client: clientOf([page([content(1)], null)]), parentId: 89, selection: 'name', incremental: false });
  await again();
  await again();
  assert.equal(plain.created.length, 2, 'without incremental every node is created again');
  assert.equal(plain.cacheData.size, 0);
});

test('reserved names and bad type names throw', async () => {
  const g = fakeGatsby();
  await assert.rejects(sourceNodes(g.args, { client: clientOf([page([content(1, { fields: {} })], null)]), parentId: 89, selection: 'name' }), /reserves; use a GraphQL alias \(myFields: fields\)/);
  await assert.rejects(sourceNodes(g.args, { client: clientOf([]), parentId: 89, selection: 'name', typeName: 'bad name' }), TypeError);
});

test('createSchemaCustomization declares the base fields', () => {
  const types: string[] = [];
  createSchemaCustomization({ actions: { createTypes: (t) => void types.push(t) } });
  createSchemaCustomization({ actions: { createTypes: (t) => void types.push(t) } }, { typeName: 'CmsPage' });
  assert.match(types[0] ?? '', /^type ExponentialContent implements Node \{/);
  assert.match(types[0] ?? '', /contentId: Int!\n {2}locationId: Int!\n {2}remoteId: String\n {2}modified: Date @dateformat\n {2}urlAlias: String/);
  assert.match(types[1] ?? '', /^type CmsPage implements Node/);
  assert.throws(() => createSchemaCustomization({ actions: { createTypes: () => undefined } }, { typeName: 'x { y }' }), TypeError);
});

/** A Joi stand-in that records the chain of each schema. */
function fakeJoi(): JoiLike {
  const schema = (kind: string, chain: string[] = [kind]): JoiSchemaLike & { chain: string[]; keys?: Record<string, JoiSchemaLike> } => {
    const next = (step: string) => schema(kind, [...chain, step]);
    return {
      chain,
      required: () => next('required'),
      description: () => next('description'),
      default: (v) => next(`default:${JSON.stringify(v)}`),
      integer: () => next('integer'),
      min: (n) => next(`min:${n}`),
      items: () => next('items'),
      uri: () => next('uri'),
      pattern: (r) => next(`pattern:${r.source}`),
      valid: (...v) => next(`valid:${v.join('|')}`),
    };
  };
  return {
    object: (keys) => Object.assign(schema('object'), keys ? { keys } : {}),
    string: () => schema('string'),
    number: () => schema('number'),
    boolean: () => schema('boolean'),
    array: () => schema('array'),
  };
}

test('pluginOptionsSchema describes every option', () => {
  const result = pluginOptionsSchema({ Joi: fakeJoi() }) as JoiSchemaLike & { keys: Record<string, { chain: string[] }> };
  assert.deepEqual(Object.keys(result.keys).sort(), ['apiKey', 'classes', 'client', 'depth', 'incremental', 'language', 'maxPages', 'pageSize', 'parentId', 'plugins', 'selection', 'siteaccess', 'sortField', 'sortOrder', 'typeName', 'url'].sort());
  assert.ok(result.keys['parentId']?.chain.includes('required'));
  assert.ok(result.keys['selection']?.chain.includes('required'));
  assert.ok(result.keys['apiKey']?.chain.some((s) => s.startsWith('pattern:')));
  assert.ok(result.keys['typeName']?.chain.includes('default:"ExponentialContent"'));
});

