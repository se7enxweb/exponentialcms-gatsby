// The base fields of the node type, declared so page queries work even before any content exists.
import assert from 'node:assert/strict';
import { createSchemaCustomization, type SchemaCustomizationArgsLike } from '@exponentialcms/gatsby';
import { show } from '../_mock/site.mjs';

const typeDefs: string[] = [];
const args: SchemaCustomizationArgsLike = { actions: { createTypes: (defs) => void typeDefs.push(defs) } };

createSchemaCustomization(args); // the default type
createSchemaCustomization(args, { typeName: 'CmsArticle' });
show(typeDefs[1]);
assert.match(typeDefs[0] ?? '', /^type ExponentialContent implements Node \{/);
assert.match(typeDefs[1] ?? '', /^type CmsArticle implements Node \{/);
for (const field of ['contentId: Int!', 'locationId: Int!', 'remoteId: String', 'modified: Date @dateformat', 'urlAlias: String']) {
  assert.ok(typeDefs[1]?.includes(field), field);
}
// your selection's fields (name, title, intro ...) are not declared: Gatsby infers them from the nodes

// a type name GraphQL does not allow is refused at once
assert.throws(() => createSchemaCustomization(args, { typeName: 'cms-article' }), TypeError);
