/**
 * A stand-in for the parts of Gatsby the plugin talks to: the node store, createNode/touchNode, createNodeId,
 * createContentDigest, the reporter and the plugin cache, and the one rule of Gatsby that matters most here: at the
 * end of sourcing, every node of a plugin that was neither created nor touched in this build is deleted. Part of the
 * examples, not of the package; Gatsby itself is not installed.
 */
import { createHash } from 'node:crypto';
import type { GatsbyNodeInput, JoiLike, JoiSchemaLike, SourceNodesArgsLike } from '@exponentialcms/gatsby';

export interface FakeGatsby {
  args: SourceNodesArgsLike;
  /** The node store, by id: what page queries would see after the build. */
  store: Map<string, GatsbyNodeInput>;
  /** What happened in the current build. */
  created: GatsbyNodeInput[];
  touched: string[];
  infos: string[];
  warnings: string[];
  panics: string[];
  /** Ends the build as Gatsby does: deletes stale nodes, returns their ids, and resets the per-build lists. */
  finishBuild(): string[];
}

/** One Gatsby "site" whose store and cache survive between builds (as .cache/ does between `gatsby build` runs). */
export function fakeGatsby(): FakeGatsby {
  const store = new Map<string, GatsbyNodeInput>();
  const cache = new Map<string, unknown>();
  const created: GatsbyNodeInput[] = [];
  const touched: string[] = [];
  const infos: string[] = [];
  const warnings: string[] = [];
  const panics: string[] = [];
  const args: SourceNodesArgsLike = {
    actions: {
      createNode: (node) => {
        created.push(node);
        store.set(node.id, node);
      },
      touchNode: (node) => {
        touched.push(node.id);
      },
    },
    // Gatsby makes a UUID from the plugin's string; a hash is as stable for the examples
    createNodeId: (input) => createHash('sha1').update(input).digest('hex').slice(0, 32),
    createContentDigest: (input) => createHash('md5').update(JSON.stringify(input)).digest('hex'),
    reporter: {
      info: (message) => void infos.push(message),
      warn: (message) => void warnings.push(message),
      panicOnBuild: (message) => void panics.push(message),
    },
    getNode: (id) => store.get(id),
    getNodesByType: (type) => [...store.values()].filter((n) => n.internal.type === type),
    cache: { get: async (key) => cache.get(key), set: async (key, value) => cache.set(key, value) },
  };
  return {
    args,
    store,
    created,
    touched,
    infos,
    warnings,
    panics,
    finishBuild() {
      const alive = new Set([...created.map((n) => n.id), ...touched]);
      const deleted = [...store.keys()].filter((id) => !alive.has(id));
      for (const id of deleted) store.delete(id);
      created.length = 0;
      touched.length = 0;
      infos.length = 0;
      warnings.length = 0;
      panics.length = 0;
      return deleted;
    },
  };
}

/** What a recording Joi learned about one option. */
export interface RecordedKey {
  type: string;
  required: boolean;
  default?: unknown;
  description?: string;
  valid?: unknown[];
  pattern?: RegExp;
  integer?: boolean;
  min?: number;
}

/** The object schema as recorded: its keys and the xor/oxor rules. */
export interface RecordedSchema {
  keys: Record<string, RecordedKey>;
  xor: string[][];
  oxor: string[][];
}

/**
 * A Joi stand-in that records what pluginOptionsSchema declares, so an example can show and check the schema without
 * Gatsby. Gatsby itself passes the real Joi, which also validates.
 */
export function recordingJoi(): { Joi: JoiLike; root(): RecordedSchema } {
  let last: RecordedSchema | undefined;
  const schema = (type: string, keys?: Record<string, JoiSchemaLike>): JoiSchemaLike => {
    const info: RecordedKey = { type, required: false };
    const recorded: RecordedSchema = { keys: {}, xor: [], oxor: [] };
    const self: JoiSchemaLike & { info: RecordedKey } = {
      info,
      required: () => ((info.required = true), self),
      description: (text) => ((info.description = text), self),
      default: (value) => ((info.default = value), self),
      integer: () => ((info.integer = true), self),
      min: (limit) => ((info.min = limit), self),
      items: () => self,
      uri: () => self,
      pattern: (regex) => ((info.pattern = regex), self),
      valid: (...values) => ((info.valid = values), self),
      xor: (...peers) => (recorded.xor.push(peers), self),
      oxor: (...peers) => (recorded.oxor.push(peers), self),
    };
    if (keys) {
      for (const [name, value] of Object.entries(keys)) recorded.keys[name] = (value as JoiSchemaLike & { info: RecordedKey }).info;
      last = recorded;
    }
    return self;
  };
  const Joi: JoiLike = {
    object: (keys) => schema('object', keys),
    string: () => schema('string'),
    number: () => schema('number'),
    boolean: () => schema('boolean'),
    array: () => schema('array'),
  };
  return {
    Joi,
    root() {
      if (!last) throw new Error('pluginOptionsSchema was not called');
      return last;
    },
  };
}
