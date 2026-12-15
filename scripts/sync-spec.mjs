#!/usr/bin/env node
// Replaces public/openapi.json with a new Roamify API specification, byte for byte.
//
//   npm run sync:spec -- <path-or-url>
//   npm run sync:spec -- -            (read the specification from standard input)
//
// The API reference (/api-reference/), the .md copies and Ask AI are all generated from this one
// file, so updating it updates them all. It refuses anything that is not an OpenAPI 3 document with
// paths, and lists the operations that were added or removed, so links to them can be checked.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const target = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'openapi.json');
const source = process.argv[2] ?? process.env.ROAMIFY_SPEC_SOURCE;

if (!source) {
  console.error('Usage: npm run sync:spec -- <path-or-url>, or "-" to read standard input.');
  process.exit(1);
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

async function load(from) {
  if (from === '-') return readStdin();
  if (/^https?:\/\//.test(from)) {
    const response = await fetch(from, { headers: { Accept: 'application/json' } });
    if (!response.ok) throw new Error(`GET ${from} answered ${response.status}.`);
    return response.text();
  }
  return readFile(path.resolve(from), 'utf8');
}

const text = await load(source);

// Refuse anything that is not an OpenAPI 3 document with paths, so a wrong file never lands here.
let document;
try {
  document = JSON.parse(text);
} catch {
  console.error('The source is not valid JSON.');
  process.exit(1);
}
// `typeof null` and an array are objects too: paths and each path item must be plain objects.
const isObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value);
if (
  typeof document?.openapi !== 'string' ||
  !document.openapi.startsWith('3.') ||
  !isObject(document.paths) ||
  !Object.values(document.paths).every(isObject)
) {
  console.error('The source is not an OpenAPI 3 document with paths.');
  process.exit(1);
}

let previous = '';
try {
  previous = await readFile(target, 'utf8');
} catch {
  // first sync
}

const methods = ['get', 'put', 'post', 'delete', 'patch'];
const operationsOf = (doc) =>
  new Set(
    Object.entries(doc?.paths ?? {}).flatMap(([route, item]) =>
      Object.keys(item ?? {})
        .filter((key) => methods.includes(key))
        .map((key) => `${key.toUpperCase()} ${route}`),
    ),
  );

if (previous === text) {
  console.log('public/openapi.json is already up to date.');
} else {
  await writeFile(target, text);
  const after = operationsOf(document);
  let before = new Set();
  try {
    before = operationsOf(JSON.parse(previous));
  } catch {
    // first sync, or the old file was not JSON
  }
  console.log(`Updated public/openapi.json: ${document.info?.title ?? 'untitled'} ${document.info?.version ?? ''}, ${after.size} operations.`);
  for (const op of after) if (!before.has(op)) console.log(`  added   ${op}`);
  for (const op of before) if (!after.has(op)) console.log(`  removed ${op}`);
  console.log('Run `npm run build` and `npm run check:links` to catch guide pages that link to a removed operation.');
}
