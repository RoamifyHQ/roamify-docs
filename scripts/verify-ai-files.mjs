#!/usr/bin/env node
// Fails if any docs page is missing from the files for AI agents, or if one of those files is malformed.
//
//   npm run build && npm start          (in one terminal)
//   npm run verify:ai [base-url]        (default http://localhost:3000)
//
// The page list comes from content/docs, independent of the site, so a page the site fails to pick up
// cannot pass just because it is missing everywhere.

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { footerMarkdownPages, site } from '../site.config.mjs';
import { readSitemaps } from './sitemap-locs.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = (process.argv[2] ?? process.env.ROAMIFY_DOCS_CHECK_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
const errors = [];

async function get(path) {
  const response = await fetch(base + path);
  if (!response.ok) {
    errors.push(`${path} answered ${response.status}`);
    return { text: '', headers: response.headers };
  }
  return { text: await response.text(), headers: response.headers };
}

// Translations sit beside the English file as page.<lang>.mdx (lib/i18n.ts). They are not part of the
// English files for AI agents; they are checked below against the sitemap and their own URL.
const translatedFile = /\.([a-z]{2,3}(?:-[A-Za-z]+)?)\.mdx$/;
const translations = []; // { route, lang }
const routes = [];
const walk = (dir) => {
  for (const entry of readdirSync(join(ROOT, 'content/docs', dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) walk(rel);
    // A folder in parentheses, like (guides), groups pages without adding to their URL.
    else if (translatedFile.test(entry.name)) {
      const lang = entry.name.match(translatedFile)[1];
      const route = rel.replace(translatedFile, '').replace(/(^|\/)\([^/]+\)(?=\/|$)/g, '').replace(/^\//, '').replace(/(^|\/)index$/, '');
      translations.push({ route, lang });
    } else if (entry.name.endsWith('.mdx'))
      routes.push(rel.replace(/(^|\/)\([^/]+\)(?=\/|$)/g, '').replace(/^\//, '').replace(/\.mdx$/, '').replace(/(^|\/)index$/, ''));
  }
};
walk('');

// The API reference pages for each operation and webhook event come from public/openapi.json and have
// no .mdx file, so add their routes the same way lib/openapi-names.ts names them.
const kebabCase = (text) =>
  text
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
const tagFolder = (tag) =>
  tag
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
const generated = [];
if (existsSync(join(ROOT, 'public/openapi.json'))) {
  try {
    const spec = JSON.parse(readFileSync(join(ROOT, 'public/openapi.json'), 'utf8'));
    for (const [path, item] of Object.entries(spec.paths ?? {})) {
      for (const method of ['get', 'put', 'post', 'delete', 'patch']) {
        const operation = item?.[method];
        if (!operation) continue;
        const tag = operation.tags?.[0] ?? 'other';
        generated.push(`api-reference/${tagFolder(tag)}/${kebabCase(operation.operationId ?? `${method}-${path}`)}`);
      }
    }
    for (const name of Object.keys(spec.webhooks ?? {})) generated.push(`api-reference/webhooks/${kebabCase(name)}`);
  } catch {
    // reported below, where the specification itself is checked
  }
}
routes.push(...generated);

for (const route of footerMarkdownPages) {
  if (!routes.includes(route)) errors.push(`footer links to ${route || 'index'}.md but no such page exists`);
}

const llms = (await get('/llms.txt')).text;
const full = (await get('/llms-full.txt')).text;
const { xml: sitemap } = await readSitemaps(base);
const robots = (await get('/robots.txt')).text;

for (const route of routes) {
  const url = route === '' ? `${site.url}/` : `${site.url}/${route}/`;
  const mdPath = route === '' ? '/index.md' : `/${route}.md`;
  const { text: md, headers } = await get(mdPath);
  if (md && !headers.get('content-type')?.startsWith('text/markdown')) errors.push(`${mdPath} is not served as text/markdown`);
  if (!llms.includes(`(${site.url}${mdPath})`)) errors.push(`llms.txt does not list ${site.url}${mdPath}`);
  if (!full.includes(`<!-- source: ${url} -->`)) errors.push(`llms-full.txt does not include ${url}`);
  if (!sitemap.includes(`<loc>${url}</loc>`)) errors.push(`sitemap.xml does not list ${url}`);
  // A fence indented 4+ spaces at the top level renders as indented code, not a fenced block.
  if (/^( {4,}|\t)```/m.test(md.replace(/^[-*+\d.]+ .*(\n( {2,}.*|))*$/gm, ''))) errors.push(`${mdPath} has an indented code fence`);
  const prose = md.replace(/^\s*```[\s\S]*?^\s*```/gm, '');
  if (/<(Callout|Tabs|Tab|Image|ImageZoom|Accordions?|Cards?)\b|^import /m.test(prose)) errors.push(`${mdPath} still contains JSX or imports`);

  const negotiated = await fetch(base + (route === '' ? '/' : `/${route}/`), { headers: { Accept: 'text/markdown' } });
  if (!negotiated.headers.get('content-type')?.startsWith('text/markdown')) {
    errors.push(`${url} does not answer Accept: text/markdown with Markdown`);
  } else if (negotiated.headers.get('x-robots-tag')?.includes('noindex')) {
    errors.push(`${url} is noindex when served as Markdown at the page URL`);
  }
}

for (const { route, lang } of translations) {
  const path = route === '' ? `/${lang}/` : `/${lang}/${route}/`;
  if (!sitemap.includes(`<loc>${site.url}${path}</loc>`)) errors.push(`sitemap.xml does not list the translation ${path}`);
  const { text: html } = await get(path);
  if (html && !html.includes(`<html lang="${lang}"`)) errors.push(`${path} is not served with lang="${lang}"`);
}

if (existsSync(join(ROOT, 'public/openapi.json'))) {
  try {
    const spec = JSON.parse(readFileSync(join(ROOT, 'public/openapi.json'), 'utf8'));
    if (!/^3\./.test(spec.openapi) || !Object.keys(spec.paths ?? {}).length) errors.push('openapi.json is not a valid OpenAPI 3 document');
  } catch (e) {
    errors.push(`openapi.json is not valid JSON: ${e.message}`);
  }
  if (!llms.includes('/openapi.json')) errors.push('llms.txt does not link /openapi.json');
}

try {
  const catalog = JSON.parse((await get('/.well-known/api-catalog')).text);
  if (!Array.isArray(catalog.linkset) || !catalog.linkset.every((e) => e.anchor)) errors.push('api-catalog needs a linkset array with an anchor per entry');
  const index = JSON.parse((await get('/.well-known/agent-skills/index.json')).text);
  for (const skill of index.skills ?? []) {
    const path = new URL(skill.url).pathname;
    const { text } = await get(path);
    if (text && skill.digest !== `sha256:${createHash('sha256').update(text).digest('hex')}`) errors.push(`agent skill digest does not match ${path}`);
  }
  const ard = JSON.parse((await get('/.well-known/ai-catalog.json')).text);
  if (!ard.entries?.length) errors.push('ai-catalog.json has no entries');
  for (const entry of ard.entries ?? []) {
    if (['url', 'data'].filter((k) => k in entry).length !== 1) errors.push(`ai-catalog entry ${entry.identifier} needs exactly one of url or data`);
  }
} catch (e) {
  errors.push(`/.well-known files: ${e.message}`);
}
if (!/Content-Signal:/.test(robots)) errors.push('robots.txt has no Content-Signal');
if (sitemap.includes('.md<')) errors.push('sitemap.xml lists a .md URL');
if (!/Sitemap:/.test(robots) || /Disallow:\s*\//.test(robots)) errors.push('robots.txt must have a Sitemap line and must not disallow /');

if (errors.length) {
  console.error(`[verify-ai] ${errors.length} problem(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`[verify-ai] OK: ${routes.length} pages (${generated.length} generated from openapi.json) present in .md, llms.txt, llms-full.txt and sitemap.xml; ${translations.length} translated page(s) in sitemap.xml`);
