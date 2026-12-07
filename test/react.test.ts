import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { sourceNodes, type GatsbyNodeInput, type SourceNodesArgsLike } from '../src/index.js';
import { ExpImage, RichText, safeImageUrl, type ImageValue } from '../src/react.js';

const XML =
  '<section><header>Title</header><paragraph>Hello &lt;script&gt;alert(1)&lt;/script&gt; <link href="javascript:alert(1)">bad</link> ' +
  '<link node_id="60">about</link> <link href="https://exponential.earth/" target="_blank">ext</link></paragraph></section>';
const IMAGE: ImageValue = {
  alt: 'Harbour',
  variations: [
    { alias: 'i480', url: '/h-480.jpg', width: 480, height: 320 },
    { alias: 'i1200', url: '/h-1200.jpg', width: 1200, height: 800 },
    { alias: 'bad', url: 'javascript:alert(1)', width: 10, height: 10 },
  ],
};

/** A node as sourceNodes creates it, from a page of the walk with a body and an image. */
async function sourcedNode(): Promise<GatsbyNodeInput> {
  const created: GatsbyNodeInput[] = [];
  const args: SourceNodesArgsLike = {
    actions: { createNode: (node) => void created.push(node), touchNode: () => undefined },
    createNodeId: (input) => `gid-${input}`,
    createContentDigest: (input) => createHash('md5').update(JSON.stringify(input)).digest('hex'),
    reporter: { info: () => undefined, warn: () => undefined, panicOnBuild: (m) => assert.fail(m) },
  };
  const node = { id: 1, remoteId: 'r1', modified: '2026-01-01T00:00:00Z', location: { id: 11 }, urlAlias: 'a/1', name: 'N1', body: { xml: XML }, image: IMAGE };
  const client = { request: async <T>() => ({ children: { pageInfo: { hasNextPage: false, endCursor: null }, nodes: [node] } }) as T };
  await sourceNodes(args, { client, parentId: 89, selection: 'name ... on ng_article { body { xml } image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } } }', incremental: false });
  assert.equal(created.length, 1);
  return created[0] as GatsbyNodeInput;
}

test('the rich text of a sourced node renders as elements, never as markup from the content', async () => {
  const node = await sourcedNode();
  const body = node['body'] as { xml: string };
  const html = renderToStaticMarkup(createElement(RichText, { xml: body.xml, headingOffset: 1, resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}/` : undefined) }));
  assert.equal(
    html,
    '<h2>Title</h2><p>Hello &lt;script&gt;alert(1)&lt;/script&gt; bad <a href="/node/60/">about</a> <a href="https://exponential.earth/" target="_blank" rel="noopener noreferrer">ext</a></p>',
  );
});

test('the image of a sourced node renders with size, srcset, sizes and lazy loading; unsafe addresses render nothing', async () => {
  const node = await sourcedNode();
  const image = node['image'] as ImageValue;
  assert.equal(
    renderToStaticMarkup(createElement(ExpImage, { image, alias: 'i1200', srcSetAliases: ['i480', 'i1200', 'bad'], sizes: '100vw' })),
    '<img src="/h-1200.jpg" width="1200" height="800" alt="Harbour" srcSet="/h-480.jpg 480w, /h-1200.jpg 1200w" sizes="100vw" loading="lazy" decoding="async"/>',
  );
  assert.equal(renderToStaticMarkup(createElement(ExpImage, { image, alias: 'bad' })), '');
  assert.equal(safeImageUrl('javascript:alert(1)'), null);
  assert.equal(safeImageUrl('/a.jpg'), '/a.jpg');
});
