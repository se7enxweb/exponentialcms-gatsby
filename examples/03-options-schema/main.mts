// The options schema Gatsby validates gatsby-config against, recorded with a Joi stand-in.
import assert from 'node:assert/strict';
import { pluginOptionsSchema } from '@exponentialcms/gatsby';
import { recordingJoi } from '../_mock/gatsby.mjs';
import { show } from '../_mock/site.mjs';

const { Joi, root } = recordingJoi();
pluginOptionsSchema({ Joi });
const schema = root();

show(Object.keys(schema.keys).join(', '));
assert.deepEqual(Object.keys(schema.keys), [
  'client', 'url', 'siteaccess', 'apiKeyEnv', 'apiKey', 'parentId', 'selection', 'classes', 'depth', 'language',
  'pageSize', 'maxPages', 'sortField', 'sortOrder', 'typeName', 'incremental', 'signal', 'plugins',
]);
assert.equal(schema.keys['parentId']?.required, true);
assert.equal(schema.keys['selection']?.required, true);
assert.equal(schema.keys['depth']?.default, 1);
assert.equal(schema.keys['pageSize']?.default, 100);
assert.equal(schema.keys['maxPages']?.default, 10_000);
assert.equal(schema.keys['typeName']?.default, 'ExponentialContent');
assert.equal(schema.keys['incremental']?.default, true);
assert.deepEqual(schema.keys['sortOrder']?.valid, ['ASC', 'DESC']);
assert.equal(schema.keys['sortField']?.valid?.includes('PUBLISHED'), true);
assert.equal(schema.keys['apiKey']?.pattern?.test('expk_1_abc'), true);
assert.equal(schema.keys['apiKeyEnv']?.pattern?.test('EXPONENTIAL_API_KEY'), true);
assert.equal(schema.keys['apiKeyEnv']?.pattern?.test('1BAD'), false);
assert.equal(schema.keys['typeName']?.pattern?.test('CmsPage'), true);
assert.equal(schema.keys['typeName']?.pattern?.test('cmsPage'), false);
// exactly one of client and url; at most one of apiKey and apiKeyEnv
assert.deepEqual(schema.xor, [['client', 'url']]);
assert.deepEqual(schema.oxor, [['apiKey', 'apiKeyEnv']]);
