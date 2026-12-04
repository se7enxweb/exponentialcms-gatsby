/**
 * @exponentialcms/gatsby: a Gatsby 5 source plugin for Exponential. Gatsby loads the package root (gatsby-node.js);
 * this entry exports the same functions and types for tests and for a gatsby-node of your own.
 */
export { createSchemaCustomization, pluginOptionsSchema, sourceNodes } from './gatsby-node.js';
export type {
  ExponentialGatsbyOptions,
  GatsbyNodeInput,
  JoiLike,
  JoiSchemaLike,
  SchemaCustomizationArgsLike,
  SourceNodesArgsLike,
} from './gatsby-node.js';
