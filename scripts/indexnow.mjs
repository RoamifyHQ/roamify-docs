#!/usr/bin/env node
// Submits the sitemap URLs to IndexNow. No-ops when INDEXNOW_KEY is unset, so a build
// never fails for a missing key. The key is not printed.
//
//   INDEXNOW_KEY=... npm run indexnow [base-url]
//
// Set the same key at build time so /<key>.txt is published. See app/api/indexnow-key/route.ts.

import { site } from '../site.config.mjs';
import { readSitemaps } from './sitemap-locs.mjs';

const key = process.env.INDEXNOW_KEY ?? '';
if (!/^[A-Za-z0-9-]{8,128}$/.test(key)) {
  console.log('[indexnow] INDEXNOW_KEY is unset or invalid, so nothing was submitted.');
  process.exit(0);
}

const base = (process.argv[2] ?? site.url).replace(/\/+$/, '');
const host = new URL(site.url).host;
const { pages } = await readSitemaps(base);
const urlList = pages.map((pathname) => `${site.url}${pathname === '/' ? '/' : pathname}`);
const response = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host,
    key,
    keyLocation: `${site.url}/${key}.txt`,
    urlList,
  }),
});

if (!response.ok) {
  console.error(`[indexnow] IndexNow answered ${response.status} for ${urlList.length} URL(s).`);
  process.exit(1);
}
console.log(`[indexnow] Submitted ${urlList.length} URL(s).`);
