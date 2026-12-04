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
  assert.equal(first?.id, 'gid-exponential-["CmsPage","","","eng-GB"]-11');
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

test('a failed walk creates nothing, touches the nodes of its own last build and panics', async () => {
  const other: GatsbyNodeInput = { id: 'other', parent: null, children: [], internal: { type: 'SomethingElse', contentDigest: 'y' } };
  const g = fakeGatsby([other]);
  await sourceNodes(g.args, { client: clientOf([page([content(1)], null)]), parentId: 89, selection: 'name' });
  const built = g.created.map((n) => n.id);
  g.created.length = 0;
  const client = clientOf([page([content(1)], 'c1'), page([content(2)], 'c1')]);
  await sourceNodes(g.args, { client, parentId: 89, selection: 'name' });
  assert.equal(g.created.length, 0);
  assert.deepEqual(g.touched, built);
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
  assert.deepEqual(g.touched, ['gid-exponential-["ExponentialContent","","",""]-11']);
  assert.equal(g.created.length, 3);
  assert.equal(g.created[2]?.['name'], 'changed');
  const plain = fakeGatsby();
  const again = () => sourceNodes(plain.args, { client: clientOf([page([content(1)], null)]), parentId: 89, selection: 'name', incremental: false });
  await again();
  await again();
  assert.equal(plain.created.length, 2, 'without incremental every node is created again');
  // no digests without incremental; only the node ids, which a failed walk needs to keep this entry's nodes
  assert.deepEqual([...plain.cacheData.keys()], ['exponential-nodes:["ExponentialContent","","",""]:89']);
});

test('a reserved field name goes through panicOnBuild before any node is created', async () => {
  const g = fakeGatsby();
  await sourceNodes(g.args, { client: clientOf([page([content(1)], null)]), parentId: 89, selection: 'name' });
  const built = g.created.map((n) => n.id);
  g.created.length = 0;
  // the first content is fine, the second reads a reserved name: neither becomes a node
  await sourceNodes(g.args, { client: clientOf([page([content(1), content(2, { fields: {} })], null)]), parentId: 89, selection: 'name' });
  assert.equal(g.created.length, 0);
  assert.deepEqual(g.touched, built);
  assert.match(g.panics[0] ?? '', /cannot become Gatsby nodes; 1 nodes of the last build were kept\. .*reserves; use a GraphQL alias \(myFields: fields\)/);
});

test('bad type names throw', async () => {
  const g = fakeGatsby();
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
type FakeSchema = JoiSchemaLike & { chain: string[]; keys?: Record<string, JoiSchemaLike> };
function fakeJoi(): JoiLike {
  const schema = (kind: string, chain: string[] = [kind], keys?: Record<string, JoiSchemaLike>): FakeSchema => {
    const next = (step: string) => schema(kind, [...chain, step], keys);
    return {
      chain,
      ...(keys ? { keys } : {}),
      required: () => next('required'),
      description: () => next('description'),
      default: (v) => next(`default:${JSON.stringify(v)}`),
      integer: () => next('integer'),
      min: (n) => next(`min:${n}`),
      items: () => next('items'),
      uri: () => next('uri'),
      pattern: (r) => next(`pattern:${r.source}`),
      valid: (...v) => next(`valid:${v.join('|')}`),
      xor: (...p) => next(`xor:${p.join('|')}`),
      oxor: (...p) => next(`oxor:${p.join('|')}`),
    };
  };
  return {
    object: (keys) => schema('object', ['object'], keys),
    string: () => schema('string'),
    number: () => schema('number'),
    boolean: () => schema('boolean'),
    array: () => schema('array'),
  };
}

test('pluginOptionsSchema describes every option, one of client and url, one of apiKey and apiKeyEnv', () => {
  const result = pluginOptionsSchema({ Joi: fakeJoi() }) as FakeSchema;
  const keys = (result.keys ?? {}) as Record<string, FakeSchema>;
  assert.deepEqual(Object.keys(keys).sort(), ['apiKey', 'apiKeyEnv', 'classes', 'client', 'depth', 'incremental', 'language', 'maxPages', 'pageSize', 'parentId', 'plugins', 'selection', 'siteaccess', 'signal', 'sortField', 'sortOrder', 'typeName', 'url'].sort());
  assert.ok(keys['parentId']?.chain.includes('required'));
  assert.ok(keys['selection']?.chain.includes('required'));
  assert.ok(keys['apiKey']?.chain.some((s) => s.startsWith('pattern:')));
  assert.ok(keys['apiKeyEnv']?.chain.some((s) => s.startsWith('pattern:')));
  assert.ok(keys['typeName']?.chain.includes('default:"ExponentialContent"'));
  assert.deepEqual(result.chain.slice(-2), ['xor:client|url', 'oxor:apiKey|apiKeyEnv']);
});

test('node ids and the cache key separate type, site, siteaccess, language and parent', async () => {
  const ids = new Set<string>();
  for (const extra of [{}, { language: 'ger-DE' }, { typeName: 'Other' }, { siteaccess: 'eng' }]) {
    const g = fakeGatsby();
    await sourceNodes(g.args, { client: clientOf([page([content(1)], null)]), parentId: 89, selection: 'name', ...extra });
    ids.add(g.created[0]?.id ?? '');
  }
  assert.equal(ids.size, 4);
  const g = fakeGatsby();
  await sourceNodes(g.args, { client: clientOf([page([content(1)], null)]), parentId: 89, selection: 'name' });
  await sourceNodes(g.args, { client: clientOf([page([content(1)], null)]), parentId: 90, selection: 'name' });
  assert.deepEqual([...g.cacheData.keys()], [
    'exponential-digests:["ExponentialContent","","",""]:89',
    'exponential-nodes:["ExponentialContent","","",""]:89',
    'exponential-digests:["ExponentialContent","","",""]:90',
    'exponential-nodes:["ExponentialContent","","",""]:90',
  ]);
  const endpoint = fakeGatsby();
  await sourceNodes(endpoint.args, { client: Object.assign(clientOf([page([content(1)], null)]), { endpoint: 'https://a.example/api/graphql' }), parentId: 89, selection: 'name' });
  assert.match(endpoint.created[0]?.id ?? '', /https:\/\/a\.example\/api\/graphql/);
});

test('apiKeyEnv reads the key from the environment; apiKey warns; client and url together are refused', async () => {
  const both = fakeGatsby();
  await sourceNodes(both.args, { client: clientOf([]), url: 'https://x', parentId: 1, selection: 'name' });
  assert.match(both.panics[0] ?? '', /a client or a url, not both/);
  const missing = fakeGatsby();
  await sourceNodes(missing.args, { url: 'https://x', apiKeyEnv: 'EXPONENTIAL_TEST_KEY_NOT_SET', parentId: 1, selection: 'name' });
  assert.match(missing.panics[0] ?? '', /EXPONENTIAL_TEST_KEY_NOT_SET is not set/);
  const badName = fakeGatsby();
  await sourceNodes(badName.args, { url: 'https://x', apiKeyEnv: 'A-B', parentId: 1, selection: 'name' });
  assert.match(badName.panics[0] ?? '', /not an environment variable name/);
  const seen: string[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (_input, init) => {
    seen.push(new Headers(init?.headers).get('authorization') ?? '');
    return new Response(JSON.stringify({ data: page([], null) }), { headers: { 'content-type': 'application/json' } });
  };
  try {
    process.env['EXPONENTIAL_TEST_KEY'] = 'expk_1_fromenv';
    const env = fakeGatsby();
    await sourceNodes(env.args, { url: 'https://x', apiKeyEnv: 'EXPONENTIAL_TEST_KEY', parentId: 1, selection: 'name' });
    assert.deepEqual(env.panics, []);
    assert.equal(env.warnings.length, 0);
    const inline = fakeGatsby();
    await sourceNodes(inline.args, { url: 'https://x', apiKey: 'expk_1_inline', parentId: 1, selection: 'name' });
    assert.match(inline.warnings[0] ?? '', /pluginOptions.*use apiKeyEnv/);
  } finally {
    globalThis.fetch = realFetch;
    delete process.env['EXPONENTIAL_TEST_KEY'];
  }
  assert.deepEqual(seen, ['Bearer expk_1_fromenv', 'Bearer expk_1_inline']);
});

test('the signal reaches every request and an abort keeps the last build', async () => {
  const g = fakeGatsby();
  await sourceNodes(g.args, { client: clientOf([page([content(1)], null)]), parentId: 89, selection: 'name' });
  const built = g.created.map((n) => n.id);
  g.created.length = 0;
  const controller = new AbortController();
  const seen: (AbortSignal | undefined)[] = [];
  const pages = [page([content(1)], 'c1'), page([content(2)], null)];
  const client = {
    request: async <T>(_document: string, _variables?: Record<string, unknown>, options?: { signal?: AbortSignal }) => {
      seen.push(options?.signal);
      controller.abort(new Error('the build was cancelled'));
      return pages.shift() as T;
    },
  };
  await sourceNodes(g.args, { client, parentId: 89, selection: 'name', signal: controller.signal });
  assert.equal(seen.length, 1, 'no request after the abort');
  assert.equal(seen[0], controller.signal);
  assert.equal(g.created.length, 0);
  assert.deepEqual(g.touched, built);
  assert.match(g.panics[0] ?? '', /could not be read completely; 1 nodes of the last build were kept\. the build was cancelled/);
});

test('a failed walk leaves the nodes of another entry of the same type to that entry', async () => {
  const g = fakeGatsby();
  await sourceNodes(g.args, { client: clientOf([page([content(1)], null)]), parentId: 89, selection: 'name', language: 'eng-GB' });
  await sourceNodes(g.args, { client: clientOf([page([content(5)], null)]), parentId: 90, selection: 'name', language: 'ger-DE' });
  const [mine, theirs] = g.created.map((n) => n.id);
  await sourceNodes(g.args, { client: { request: async () => Promise.reject(new Error('HTTP 502')) }, parentId: 89, selection: 'name', language: 'eng-GB' });
  assert.deepEqual(g.touched, [mine]);
  assert.ok(theirs && !g.touched.includes(theirs));
  // without Gatsby's cache the ids of the last build are unknown: every node of the type stays
  const noCache: SourceNodesArgsLike = { ...g.args };
  delete noCache.cache;
  g.touched.length = 0;
  await sourceNodes(noCache, { client: { request: async () => Promise.reject(new Error('HTTP 502')) }, parentId: 89, selection: 'name' });
  assert.deepEqual([...g.touched].sort(), [mine, theirs].sort());
});
