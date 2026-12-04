/**
 * A content tree in a mock Exponential site, answered to the walk query of @exponentialcms/query (operation
 * ExponentialWalkChildren) with real cursors, as a site would answer it. Part of the examples, not of the package.
 */
import { mockSite, type MockSite } from './site.mjs';

/** One content location of the mock tree. */
export interface TreeItem {
  id: number;
  nodeId: number;
  parentNodeId: number;
  name: string;
  classIdentifier: string;
  urlAlias: string | null;
  modified: string;
  /** Fields of the class, answered for `... on <class> { ... }` selections. */
  fields?: Record<string, unknown>;
  /** Content of another language: name by language code. */
  names?: Record<string, string>;
}

/** The demo magazine: a section below node 89 with three articles and a folder with one more. */
export function demoTree(): TreeItem[] {
  return [
    { id: 312, nodeId: 868, parentNodeId: 89, name: 'Ten minutes of mobility', classIdentifier: 'ng_article', urlAlias: 'fitness/ten-minutes-of-mobility', modified: '2026-11-01T09:00:00+00:00', fields: { title: 'Ten minutes of mobility', intro: { html: '<p>Start the day loose.</p>' } }, names: { 'ger-DE': 'Zehn Minuten Mobilität' } },
    { id: 313, nodeId: 869, parentNodeId: 89, name: 'Breakfast that lasts', classIdentifier: 'ng_article', urlAlias: 'fitness/breakfast-that-lasts', modified: '2026-11-02T09:00:00+00:00', fields: { title: 'Breakfast that lasts', intro: { html: '<p>Oats, slowly.</p>' } } },
    { id: 400, nodeId: 870, parentNodeId: 89, name: 'Recipes', classIdentifier: 'folder', urlAlias: 'fitness/recipes', modified: '2026-10-01T09:00:00+00:00' },
    { id: 314, nodeId: 871, parentNodeId: 870, name: 'Green lentil soup', classIdentifier: 'ng_article', urlAlias: 'fitness/recipes/green-lentil-soup', modified: '2026-11-03T09:00:00+00:00', fields: { title: 'Green lentil soup', intro: { html: '<p>Warm and cheap.</p>' } } },
  ];
}

const encode = (n: number): string => Buffer.from(`exp:${n}`).toString('base64');
const decode = (cursor: string): number => Number(Buffer.from(cursor, 'base64').toString().slice(4));

/** Ways to break the mock, for the failure examples. */
export interface TreeSiteOptions {
  /** Repeat the previous cursor on this page (a broken server): the walk must throw. */
  repeatCursorOnPage?: number;
  /** Answer 503 from this request on: the client gives up after its retries, the walk throws. */
  failFromRequest?: number;
  /** Answer the requests with a personal API key only (401 otherwise). */
  requireKey?: string;
}

/** A mock site that answers the walk below any node, depth-first in path order, honouring depth, classes, first, after and language. */
export function treeSite(items: TreeItem[] = demoTree(), options: TreeSiteOptions = {}): MockSite {
  let requests = 0;
  let pages = 0;
  return mockSite({
    operations: {
      ExponentialWalkChildren: (request) => {
        requests++;
        if (options.failFromRequest !== undefined && requests >= options.failFromRequest) return { status: 503, text: 'Service Unavailable' };
        if (options.requireKey !== undefined && request.headers.get('Authorization') !== `Bearer ${options.requireKey}`) {
          return { status: 401, errors: [{ message: 'The API key is not valid.', extensions: { code: 'FORBIDDEN' } }] };
        }
        pages++;
        const v = request.variables ?? {};
        const parentId = Number(v['parentId']);
        const depth = Number(v['depth'] ?? 1);
        const classes = v['classes'] as string[] | undefined;
        const language = v['language'] as string | undefined;
        const below = (nodeId: number, level: number): TreeItem[] =>
          level > depth ? [] : items.filter((p) => p.parentNodeId === nodeId).flatMap((p) => [p, ...below(p.nodeId, level + 1)]);
        const all = below(parentId, 1).filter((p) => !classes || classes.includes(p.classIdentifier));
        const first = Number(v['first'] ?? 25);
        const start = typeof v['after'] === 'string' ? decode(v['after']) + 1 : 0;
        const slice = all.slice(start, start + first);
        const hasNextPage = start + first < all.length;
        const endCursor = options.repeatCursorOnPage === pages && typeof v['after'] === 'string' ? v['after'] : encode(start + slice.length - 1);
        return {
          data: {
            children: {
              pageInfo: { hasNextPage, endCursor: slice.length > 0 ? endCursor : null },
              nodes: slice.map((p) => ({
                id: p.id,
                remoteId: `remote-${p.id}`,
                modified: p.modified,
                location: { id: p.nodeId },
                name: (language && p.names?.[language]) ?? p.name,
                language: language && p.names?.[language] ? language : 'eng-GB',
                classIdentifier: p.classIdentifier,
                urlAlias: p.urlAlias,
                ...(p.fields ?? {}),
              })),
            },
          },
          cacheTags: ['ez-all', `pl${parentId}`],
        };
      },
    },
  });
}
