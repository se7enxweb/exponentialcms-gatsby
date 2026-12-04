// Ambient names the documentation's code blocks may use without setting them up first (scripts/check-doc-blocks.mjs
// type-checks every block with these files). Each stands for something your own Gatsby site has.
import type { ExponentialClient } from '@exponentialcms/client';
import type { SourceNodesArgsLike } from '@exponentialcms/gatsby';

declare global {
  /** A client of your site, as `createClient({ url, siteaccess })` makes it. */
  const client: ExponentialClient;
  /** The arguments Gatsby passes to `sourceNodes` (actions, createNodeId, reporter, cache ...). */
  const gatsbyArgs: SourceNodesArgsLike;
  /** The Web Request a route of your server received (a webhook receiver). */
  const request: Request;
}

export {};
