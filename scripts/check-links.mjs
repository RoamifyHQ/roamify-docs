#!/usr/bin/env node
// Checks every internal link of the built site, fragments included.
//
//   npm run build && npm start          (in one terminal)
//   npm run check:links [base-url]      (default http://localhost:3000)
//
// It reads the page list from sitemap.xml, fetches each page and its Markdown copy, and checks that every
// link to this site answers 200 and that every #fragment names an id on the target page. Links to the
// public URL (https://docs.getroamify.com/...) count as internal and are checked against the base URL.

import { site } from '../site.config.mjs';

const base = (process.argv[2] ?? process.env.ROAMIFY_DOCS_CHECK_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
const publicOrigin = new URL(site.url).origin;

const pages = new Map(); // path -> Promise<{ status, body }>
function fetchPage(pathname) {
  if (!pages.has(pathname)) {
    pages.set(
      pathname,
      fetch(base + pathname, { redirect: 'manual' }).then(async (response) => ({
        status: response.status,
        body: response.headers.get('content-type')?.includes('text/html') ? await response.text() : '',
      })),
    );
  }
  return pages.get(pathname);
}

const sitemap = await fetch(`${base}/sitemap.xml`).then((response) => {
  if (!response.ok) throw new Error(`${base}/sitemap.xml answered ${response.status}. Is the site running?`);
  return response.text();
});
const sources = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
// The Markdown copies hold the same links in Markdown form. They are English only: a translated page,
// under its /<lang>/ prefix, has no .md copy.
const languagePrefix = /^\/([a-z]{2,3}(?:-[A-Za-z]+)?)\//;
const isLocalized = (p) => languagePrefix.test(p) && !/^\/(api|og)\//.test(p);
const markdownSources = sources
  .filter((p) => !isLocalized(p))
  .map((p) => (p === '/' ? '/index.md' : `${p.replace(/\/$/, '')}.md`));

const links = []; // { from, href }
for (const from of sources) {
  const { status, body } = await fetchPage(from);
  if (status !== 200) {
    links.push({ from: 'sitemap.xml', href: from });
    continue;
  }
  for (const match of body.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) links.push({ from, href: match[1] });
}
for (const from of [...markdownSources, '/llms.txt', '/llms-full.txt']) {
  const response = await fetch(base + from);
  if (!response.ok) {
    links.push({ from: 'markdown copy', href: from });
    continue;
  }
  const text = await response.text();
  for (const match of text.matchAll(/\]\(((?:https?:\/\/[^/\s)]+)?\/[^)\s]*)\)/g)) links.push({ from, href: match[1] });
}

const broken = [];
const checked = new Set();
for (const { from, href } of links) {
  let url;
  try {
    url = new URL(href.replaceAll('&amp;', '&'), base + from);
  } catch {
    broken.push(`${from} -> ${href} (not a URL)`);
    continue;
  }
  if (url.origin === publicOrigin) url = new URL(url.pathname + url.hash, base);
  if (url.origin !== new URL(base).origin) continue;
  const key = `${from} ${url.pathname}${url.hash}`;
  if (checked.has(key)) continue;
  checked.add(key);

  const { status, body } = await fetchPage(url.pathname);
  if (status !== 200) {
    broken.push(`${from} -> ${url.pathname} (${status})`);
    continue;
  }
  const fragment = decodeURIComponent(url.hash.slice(1));
  if (fragment && body && !body.includes(`id="${fragment}"`)) {
    broken.push(`${from} -> ${url.pathname}#${fragment} (no such id)`);
  }
}

if (broken.length > 0) {
  console.error(broken.join('\n'));
  console.error(`\n${broken.length} broken link(s).`);
  process.exit(1);
}
console.log(`check:links passed: ${sources.length} pages, ${checked.size} links checked.`);
