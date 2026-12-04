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
 * reach the end creates nothing, keeps every node of the last build and fails the build (reporter.panicOnBuild).
 * Gatsby's objects are typed structurally: this package never installs gatsby.
 */

import { apiKey, createClient, type ExponentialClient } from '@exponentialcms/client';
import { collectChildren, type SortField, type SortOrder, type WalkedNode, type WalkOptions } from '@exponentialcms/query';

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
}

/** A Gatsby node as this plugin creates it. */
export interface GatsbyNodeInput {
  id: string;
  parent: null;
  children: string[];
  internal: { type: string; contentDigest: string };
  [field: string]: unknown;
}

/** The part of Gatsby's sourceNodes arguments the plugin uses. */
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

/** The part of Gatsby's createSchemaCustomization arguments the plugin uses. */
export interface SchemaCustomizationArgsLike {
  actions: { createTypes(typeDefs: string): unknown };
}

/** The Joi methods the options schema uses (Gatsby passes its own Joi). */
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
 * The options schema Gatsby validates gatsby-config against.
 *
 *   exports.pluginOptionsSchema = pluginOptionsSchema;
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
    plugins: Joi.array(),
  })
    .xor('client', 'url')
    .oxor('apiKey', 'apiKeyEnv');
}

/**
 * Declares the base fields of the node type, so queries work even before any content exists; the fields of your
 * selection are inferred.
 *
 *   exports.createSchemaCustomization = createSchemaCustomization;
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
 * Creates a node per content below options.parentId. A failed walk creates nothing, touches every node of the last
 * build (so Gatsby deletes none) and calls reporter.panicOnBuild.
 *
 *   exports.sourceNodes = (args, options) => sourceNodes(args, options);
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
    nodes = await collectChildren<{ urlAlias?: string | null }>(clientOf(options), walk);
  } catch (error) {
    // keep what the last build had: Gatsby deletes every node that was neither created nor touched
    const kept = args.getNodesByType?.(type) ?? [];
    for (const node of kept) actions.touchNode(node);
    const failure = error instanceof Error ? error : new Error(String(error));
    reporter.panicOnBuild(`exponential: the content below node ${options.parentId} could not be read completely; ${kept.length} nodes of the last build were kept. ${failure.message}`, failure);
    return;
  }

  const previous = incremental ? ((await args.cache?.get(cacheKey)) as Record<string, string> | undefined) ?? {} : {};
  const digests: Record<string, string> = {};
  let created = 0;
  let touched = 0;
  for (const node of nodes) {
    if (!node.location || typeof node.location.id !== 'number') {
      reporter.warn(`exponential: content ${node.id} has no location, left out`);
      continue;
    }
    const id = createNodeId(`exponential-${source}-${node.location.id}`);
    const fields = fieldsOf(node);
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
  reporter.info(`exponential: ${created} ${type} nodes created, ${touched} unchanged`);
}
