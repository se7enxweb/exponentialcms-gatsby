/**
 * A Gatsby 5 source plugin for Exponential. The package root is the plugin:
 *
 *   // gatsby-config.js
 *   module.exports = { plugins: [{
 *     resolve: '@exponentialcms/gatsby',
 *     options: { url: 'https://www.example.com', siteaccess: 'site', parentId: 89, depth: 3, classes: ['ng_article'],
 *                selection: 'name ... on ng_article { body { xml } }' },
 *   }] };
 *
 * Each content below the node becomes an ExponentialContent node (the type name is an option). A walk that does not
 * reach the end, or a selection Gatsby cannot store, creates nothing, keeps this entry's nodes of the last build and
 * fails the build (reporter.panicOnBuild).
 * Gatsby's objects are typed structurally: this package never installs gatsby.
 */

import { apiKey, createClient, type ExponentialClient } from '@exponentialcms/client';
import { collectChildren, type RequestClient, type SortField, type SortOrder, type WalkedNode, type WalkOptions } from '@exponentialcms/query';

/**
 * The options of the plugin, as written in `gatsby-config` under `options`. Exactly one of `client` and `url`;
 * `parentId` and `selection` are required. Gatsby validates them with {@link pluginOptionsSchema} before the build
 * starts. See docs/configuration.md for every option with its default.
 *
 * @example
 * ```ts
 * import type { ExponentialGatsbyOptions } from '@exponentialcms/gatsby';
 *
 * const options: ExponentialGatsbyOptions = {
 *   url: 'https://www.example.com',
 *   siteaccess: 'site',
 *   apiKeyEnv: 'EXPONENTIAL_API_KEY', // the name of the variable, never the key
 *   parentId: 89,
 *   depth: 3,
 *   classes: ['ng_article'],
 *   selection: 'name ... on ng_article { title intro { html } }',
 *   language: 'eng-GB',
 *   pageSize: 50,
 *   maxPages: 1000,
 *   sortField: 'PUBLISHED',
 *   sortOrder: 'DESC',
 *   typeName: 'ExponentialContent',
 *   incremental: true,
 * };
 * ```
 */
export interface ExponentialGatsbyOptions {
  /** A client of yours; or url (+ siteaccess, apiKeyEnv) and the plugin makes one. Exactly one of client and url. */
  client?: Pick<ExponentialClient, 'request'>;
  url?: string;
  siteaccess?: string;
  /**
   * The name of the environment variable that holds a personal API key (EXPONENTIAL_API_KEY). Preferred over apiKey:
   * Gatsby keeps plugin options in its data layer, where `allSitePlugin { nodes { pluginOptions } }` can read them.
   */
  apiKeyEnv?: string;
  /** A personal API key (expk_...). Avoid it: it becomes queryable through SitePlugin.pluginOptions. Use apiKeyEnv. */
  apiKey?: string;
  /** The node the content is below. */
  parentId: number;
  /** The fields of each content; id, remoteId, modified, location { id } and urlAlias are always read. */
  selection: string;
  classes?: string[];
  depth?: number;
  language?: string;
  pageSize?: number;
  maxPages?: number;
  sortField?: SortField;
  sortOrder?: SortOrder;
  /** The GraphQL type of the nodes. Default: ExponentialContent. */
  typeName?: string;
  /** Keep digests in the plugin cache and touch unchanged nodes instead of creating them again. Default: true. */
  incremental?: boolean;
  /**
   * Stops the walk: passed to every request, and checked before each page. An aborted walk is a failed walk: the
   * nodes of this entry's last build are kept and the build is stopped with panicOnBuild.
   */
  signal?: AbortSignal;
}

/**
 * A Gatsby node as this plugin creates it: the fields of your selection, `contentId`, `locationId`, `remoteId`,
 * `modified` and `urlAlias`, plus Gatsby's `id`, `parent`, `children` and `internal`.
 *
 * @example
 * ```ts
 * import type { GatsbyNodeInput } from '@exponentialcms/gatsby';
 *
 * function pathOf(node: GatsbyNodeInput): string {
 *   return `/${String(node['urlAlias'] ?? `node/${String(node['locationId'])}`)}`;
 * }
 * ```
 */
export interface GatsbyNodeInput {
  id: string;
  parent: null;
  children: string[];
  internal: { type: string; contentDigest: string };
  [field: string]: unknown;
}

/**
 * The part of Gatsby's `sourceNodes` arguments the plugin uses, typed structurally so the package never imports
 * `gatsby`. A test passes an object of this shape (see examples/_mock/gatsby.mts).
 *
 * @example
 * ```ts
 * import { createHash } from 'node:crypto';
 * import type { SourceNodesArgsLike } from '@exponentialcms/gatsby';
 *
 * const created: unknown[] = [];
 * const args: SourceNodesArgsLike = {
 *   actions: { createNode: (node) => created.push(node), touchNode: () => undefined },
 *   createNodeId: (input) => createHash('sha1').update(input).digest('hex'),
 *   createContentDigest: (input) => createHash('md5').update(JSON.stringify(input)).digest('hex'),
 *   reporter: { info: console.log, warn: console.warn, panicOnBuild: (message) => { throw new Error(message); } },
 * };
 * ```
 */
export interface SourceNodesArgsLike {
  actions: {
    createNode(node: GatsbyNodeInput): unknown;
    touchNode(node: { id: string; internal: { type: string } }): unknown;
  };
  createNodeId(input: string): string;
  createContentDigest(input: unknown): string;
  reporter: { info(message: string): void; warn(message: string): void; panicOnBuild(message: string, error?: Error): void };
  getNode?(id: string): { id: string; internal: { type: string } } | null | undefined;
  getNodesByType?(type: string): { id: string; internal: { type: string } }[];
  cache?: { get(key: string): Promise<unknown>; set(key: string, value: unknown): Promise<unknown> };
}

/**
 * The part of Gatsby's `createSchemaCustomization` arguments the plugin uses.
 *
 * @example
 * ```ts
 * import { createSchemaCustomization, type SchemaCustomizationArgsLike } from '@exponentialcms/gatsby';
 *
 * const typeDefs: string[] = [];
 * const args: SchemaCustomizationArgsLike = { actions: { createTypes: (defs) => typeDefs.push(defs) } };
 * createSchemaCustomization(args, { typeName: 'CmsPage' });
 * ```
 */
export interface SchemaCustomizationArgsLike {
  actions: { createTypes(typeDefs: string): unknown };
}

/**
 * The methods of a Joi schema that {@link pluginOptionsSchema} calls. Gatsby passes its own Joi; tests can pass a
 * stand-in that records the calls.
 *
 * @example
 * ```ts
 * import type { JoiSchemaLike } from '@exponentialcms/gatsby';
 *
 * function describe(schema: JoiSchemaLike): JoiSchemaLike {
 *   return schema.description('documented');
 * }
 * ```
 */
export interface JoiSchemaLike {
  required(): JoiSchemaLike;
  description(text: string): JoiSchemaLike;
  default(value: unknown): JoiSchemaLike;
  integer(): JoiSchemaLike;
  min(limit: number): JoiSchemaLike;
  items(...schemas: JoiSchemaLike[]): JoiSchemaLike;
  uri(options?: Record<string, unknown>): JoiSchemaLike;
  pattern(regex: RegExp): JoiSchemaLike;
  valid(...values: unknown[]): JoiSchemaLike;
  xor(...peers: string[]): JoiSchemaLike;
  oxor(...peers: string[]): JoiSchemaLike;
}

/**
 * The part of Joi that {@link pluginOptionsSchema} uses: `object`, `string`, `number`, `boolean` and `array`.
 *
 * @example
 * ```ts
 * import { pluginOptionsSchema, type JoiLike } from '@exponentialcms/gatsby';
 *
 * declare const Joi: JoiLike; // Gatsby passes its own
 * const schema = pluginOptionsSchema({ Joi });
 * ```
 */
export interface JoiLike {
  object(keys?: Record<string, JoiSchemaLike>): JoiSchemaLike;
  string(): JoiSchemaLike;
  number(): JoiSchemaLike;
  boolean(): JoiSchemaLike;
  array(): JoiSchemaLike;
}

const DEFAULT_TYPE = 'ExponentialContent';
const TYPE_NAME = /^[A-Z][A-Za-z0-9_]*$/;
const RESERVED = ['parent', 'children', 'internal', 'fields', 'contentId', 'locationId'];
const ENV_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

function typeNameOf(options: ExponentialGatsbyOptions): string {
  const name = options.typeName ?? DEFAULT_TYPE;
  if (!TYPE_NAME.test(name)) throw new TypeError(`${name} is not a GraphQL type name`);
  return name;
}

function envValue(name: string): string | undefined {
  return (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.[name];
}

function clientOf(options: ExponentialGatsbyOptions): Pick<ExponentialClient, 'request'> {
  if (options.client && options.url) throw new TypeError('The plugin takes a client or a url, not both');
  if (options.client) return options.client;
  if (!options.url) throw new TypeError('The plugin needs a client or a url');
  const settings: Parameters<typeof createClient>[0] = { url: options.url };
  if (options.siteaccess) settings.siteaccess = options.siteaccess;
  let key = options.apiKey;
  if (options.apiKeyEnv !== undefined) {
    if (!ENV_NAME.test(options.apiKeyEnv)) throw new TypeError(`${options.apiKeyEnv} is not an environment variable name`);
    key = envValue(options.apiKeyEnv);
    if (!key) throw new TypeError(`The environment variable ${options.apiKeyEnv} is not set`);
  }
  if (key) settings.auth = apiKey(key);
  return createClient(settings);
}

/**
 * What makes the nodes of one plugin entry unique: the type, the site, the siteaccess and the language, so two entries
 * (another siteaccess, another language) never create or touch each other's nodes.
 */
function sourceKey(options: ExponentialGatsbyOptions, type: string): string {
  const site = options.url ?? (options.client as { endpoint?: unknown } | undefined)?.endpoint;
  return JSON.stringify([type, typeof site === 'string' ? site : '', options.siteaccess ?? '', options.language ?? '']);
}

/**
 * The options schema Gatsby validates `gatsby-config` against before the build: types, the required `parentId`
 * and `selection`, defaults (`depth` 1, `pageSize` 100, `maxPages` 10 000, `typeName` ExponentialContent,
 * `incremental` true), exactly one of `client` and `url`, at most one of `apiKey` and `apiKeyEnv`. The package
 * root (`gatsby-node.js`) exports it, so Gatsby finds it by itself.
 *
 * @param args - `{ Joi }`, as Gatsby passes it.
 * @returns The Joi object schema.
 *
 * @example
 * ```ts
 * // gatsby-node.ts of a site that wraps the plugin
 * import { pluginOptionsSchema } from '@exponentialcms/gatsby';
 *
 * export { pluginOptionsSchema };
 * ```
 */
export function pluginOptionsSchema({ Joi }: { Joi: JoiLike }): JoiSchemaLike {
  return Joi.object({
    client: Joi.object().description('A client of @exponentialcms/client (instead of url)'),
    url: Joi.string().uri({ scheme: ['http', 'https'] }).description('The site address, e.g. https://www.example.com'),
    siteaccess: Joi.string().description('The siteaccess to read'),
    apiKeyEnv: Joi.string().pattern(ENV_NAME).description('The environment variable that holds a personal API key (preferred over apiKey)'),
    apiKey: Joi.string().pattern(/^expk_\S+$/).description('A personal API key; avoid it, plugin options are queryable through SitePlugin.pluginOptions'),
    parentId: Joi.number().integer().min(1).required().description('The node the content is below'),
    selection: Joi.string().required().description('The GraphQL fields of each content'),
    classes: Joi.array().items(Joi.string()).description('Content classes to read'),
    depth: Joi.number().integer().min(1).default(1).description('1: the children; more: the subtree'),
    language: Joi.string().description('The language to read'),
    pageSize: Joi.number().integer().min(1).default(100),
    maxPages: Joi.number().integer().min(1).default(10_000),
    sortField: Joi.string().valid('PATH', 'PUBLISHED', 'MODIFIED', 'SECTION', 'DEPTH', 'CLASS_IDENTIFIER', 'CLASS_NAME', 'PRIORITY', 'NAME', 'NODE_ID'),
    sortOrder: Joi.string().valid('ASC', 'DESC'),
    typeName: Joi.string().pattern(TYPE_NAME).default(DEFAULT_TYPE).description('The GraphQL type of the nodes'),
    incremental: Joi.boolean().default(true).description('Touch unchanged nodes instead of creating them again'),
    signal: Joi.object().description('An AbortSignal that stops the walk'),
    plugins: Joi.array(),
  })
    .xor('client', 'url')
    .oxor('apiKey', 'apiKeyEnv');
}

/**
 * Declares the base fields of the node type (`contentId: Int!`, `locationId: Int!`, `remoteId`, `modified: Date`,
 * `urlAlias`), so page queries that name them work even when no content exists yet; the fields of your selection
 * are inferred by Gatsby from the nodes.
 *
 * @param args - Gatsby's arguments (only `actions.createTypes` is used).
 * @param options - The plugin options (only `typeName` is read).
 * @throws TypeError when `typeName` is not a GraphQL type name.
 *
 * @example
 * ```ts
 * import { createSchemaCustomization } from '@exponentialcms/gatsby';
 *
 * createSchemaCustomization({ actions: { createTypes: (defs) => console.log(defs) } }, { typeName: 'ExponentialContent' });
 * // prints the type ExponentialContent with contentId, locationId, remoteId, modified (a Date) and urlAlias
 * ```
 */
export function createSchemaCustomization({ actions }: SchemaCustomizationArgsLike, options: Partial<ExponentialGatsbyOptions> = {}): void {
  const type = typeNameOf({ parentId: 1, selection: 'id', ...options });
  actions.createTypes(`type ${type} implements Node {
  contentId: Int!
  locationId: Int!
  remoteId: String
  modified: Date @dateformat
  urlAlias: String
}`);
}

/** Turns a walked content into the fields of a Gatsby node (without id and internal). */
function fieldsOf(node: WalkedNode<{ urlAlias?: string | null }>): Record<string, unknown> {
  const fields: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(node)) {
    if (key === 'id') continue;
    if (RESERVED.includes(key)) {
      throw new Error(`exponential: the selection reads a field named ${key}, which Gatsby or this plugin reserves; use a GraphQL alias (my${key[0]?.toUpperCase()}${key.slice(1)}: ${key})`);
    }
    fields[key] = value;
  }
  fields['contentId'] = node.id;
  fields['locationId'] = node.location?.id ?? null;
  return fields;
}

/**
 * Creates one Gatsby node per content location below `options.parentId`, read with a cursor walk of
 * `@exponentialcms/query`. With `incremental` (the default) and Gatsby's cache, nodes whose content digest did not
 * change since the last build are touched instead of created again. A walk that does not reach the end (an error,
 * the `signal`), or a selection with a field name Gatsby or the plugin reserves, creates nothing, touches the nodes
 * this entry made in its last build (recorded in Gatsby's cache; other entries of the same type are left to their
 * own runs) and calls `reporter.panicOnBuild`: a partial site is never published. Every node is checked before the
 * first is created.
 *
 * @param args - Gatsby's `sourceNodes` arguments (see {@link SourceNodesArgsLike}).
 * @param options - The plugin options.
 * @throws TypeError when `typeName` is invalid; Error when the selection reads a reserved field name.
 *
 * @example
 * ```ts
 * import { createClient } from '@exponentialcms/client';
 * import { sourceNodes } from '@exponentialcms/gatsby';
 *
 * // a gatsby-node of your own that calls the plugin with a client you configured (retries, middleware ...)
 * const cms = createClient({ url: 'https://www.example.com', siteaccess: 'site', retry: { attempts: 5 } });
 * await sourceNodes(gatsbyArgs, { client: cms, parentId: 89, depth: 3, selection: 'name' });
 * ```
 */
export async function sourceNodes(args: SourceNodesArgsLike, options: ExponentialGatsbyOptions): Promise<void> {
  const { actions, createNodeId, createContentDigest, reporter } = args;
  const type = typeNameOf(options);
  const incremental = options.incremental !== false && args.cache !== undefined;
  const source = sourceKey(options, type);
  const cacheKey = `exponential-digests:${source}:${options.parentId}`;
  if (options.apiKey) {
    reporter.warn('exponential: the apiKey plugin option is readable by anyone who can query the site data (allSitePlugin { nodes { pluginOptions } }); use apiKeyEnv instead');
  }
  const nodesKey = `exponential-nodes:${source}:${options.parentId}`;
  // keeps the nodes this entry made in its last build: Gatsby deletes every node that was neither created nor
  // touched. Only this entry's own nodes (by the ids it recorded), never those of another entry of the same type.
  const keepLastBuild = async (failure: Error, what: string): Promise<void> => {
    let kept = 0;
    if (args.cache) {
      const ids = (await args.cache.get(nodesKey)) as string[] | undefined;
      for (const id of Array.isArray(ids) ? ids : []) {
        const node = args.getNode?.(id);
        if (node) {
          actions.touchNode(node);
          kept++;
        }
      }
    } else {
      // no plugin cache (a caller of its own): the ids of the last build are unknown, so every node of the type stays
      for (const node of args.getNodesByType?.(type) ?? []) {
        actions.touchNode(node);
        kept++;
      }
    }
    reporter.panicOnBuild(`exponential: ${what}; ${kept} nodes of the last build were kept. ${failure.message}`, failure);
  };
  let nodes: WalkedNode<{ urlAlias?: string | null }>[];
  try {
    const walk: WalkOptions = { parentId: options.parentId, selection: `${options.selection} urlAlias` };
    if (options.classes) walk.classes = options.classes;
    if (options.depth !== undefined) walk.depth = options.depth;
    if (options.language !== undefined) walk.language = options.language;
    if (options.pageSize !== undefined) walk.pageSize = options.pageSize;
    if (options.maxPages !== undefined) walk.maxPages = options.maxPages;
    if (options.sortField !== undefined) walk.sortField = options.sortField;
    if (options.sortOrder !== undefined) walk.sortOrder = options.sortOrder;
    if (options.signal !== undefined) walk.signal = options.signal;
    const client = clientOf(options);
    const signal = options.signal;
    // the walk checks the signal before each page; the client gets it too, so a request in flight stops as well
    const reader: RequestClient = signal
      ? { request: <T>(document: string, variables?: Record<string, unknown>) => client.request<T>(document, variables, { signal }) }
      : client;
    nodes = await collectChildren<{ urlAlias?: string | null }>(reader, walk);
  } catch (error) {
    await keepLastBuild(error instanceof Error ? error : new Error(String(error)), `the content below node ${options.parentId} could not be read completely`);
    return;
  }

  // every node is checked before the first is created, so a selection error creates nothing
  const prepared: { node: WalkedNode<{ urlAlias?: string | null }>; fields: Record<string, unknown> }[] = [];
  try {
    for (const node of nodes) {
      if (!node.location || typeof node.location.id !== 'number') {
        reporter.warn(`exponential: content ${node.id} has no location, left out`);
        continue;
      }
      prepared.push({ node, fields: fieldsOf(node) });
    }
  } catch (error) {
    await keepLastBuild(error instanceof Error ? error : new Error(String(error)), `the selection of the content below node ${options.parentId} cannot become Gatsby nodes`);
    return;
  }

  const previous = incremental ? ((await args.cache?.get(cacheKey)) as Record<string, string> | undefined) ?? {} : {};
  const digests: Record<string, string> = {};
  let created = 0;
  let touched = 0;
  const ids: string[] = [];
  for (const { node, fields } of prepared) {
    const id = createNodeId(`exponential-${source}-${node.location?.id ?? ''}`);
    ids.push(id);
    const contentDigest = createContentDigest(fields);
    digests[id] = contentDigest;
    const existing = incremental && previous[id] === contentDigest ? args.getNode?.(id) : undefined;
    if (existing) {
      actions.touchNode(existing);
      touched++;
      continue;
    }
    actions.createNode({ ...fields, id, parent: null, children: [], internal: { type, contentDigest } });
    created++;
  }
  if (incremental) await args.cache?.set(cacheKey, digests);
  await args.cache?.set(nodesKey, ids);
  reporter.info(`exponential: ${created} ${type} nodes created, ${touched} unchanged`);
}
