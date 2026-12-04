// Marks dist/esm as ES modules, so Node reads the import build as such inside this "type": "commonjs" package (the
// package root is CommonJS because Gatsby loads the root gatsby-node.js with require()).
import { writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
await writeFile(resolve(root, 'dist/esm/package.json'), '{\n  "type": "module"\n}\n');
