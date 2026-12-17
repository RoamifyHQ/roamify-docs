#!/usr/bin/env node
// Checks the SEO behavior this site has to keep: localized API reference redirects, English
// sidebar links, reciprocal sitemap hreflang, JSON-LD, and title and description lengths.
//
//   npm run build && npm start
//   npm run verify:seo [base-url]

import { readSitemaps } from './sitemap-locs.mjs';

const base = (process.argv[2] ?? process.env.ROAMIFY_DOCS_CHECK_URL ?? 'http://localhost:3000').replace(/\/+$/, '');
const errors = [];

function fail(message) {
  errors.push(message);
}

async function text(pathname) {
  const response = await fetch(base + pathname);
  return { status: response.status, body: await response.text(), type: response.headers.get('content-type') ?? '' };
}

function decode(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&#x27;', "'")
    .replaceAll('&apos;', "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCodePoint(parseInt(code, 16)));
}

async function expectRedirect(from, to) {
  const response = await fetch(base + from, { redirect: 'manual' });
  const location = response.headers.get('location') ?? '';
  let pathname = location;
  try {
    pathname = new URL(location, base).pathname;
  } catch {
    pathname = location;
  }
  if (response.status !== 308 || pathname !== to) {
    fail(`${from} -> ${response.status} ${location}, expected 308 ${to}`);
  }
}

await expectRedirect('/de/api-reference/', '/api-reference/');
await expectRedirect('/ja/api-reference/esims/get-esim/', '/api-reference/esims/get-esim/');
await expectRedirect('/zh-Hant/api-reference/webhooks/refund/', '/api-reference/webhooks/refund/');
const kept = await fetch(`${base}/zh-Hant/api-reference/webhooks/refund/?x=1`, { redirect: 'manual' });
const keptUrl = new URL(kept.headers.get('location') ?? '', base);
if (kept.status !== 308 || keptUrl.pathname !== '/api-reference/webhooks/refund/' || keptUrl.search !== '?x=1') {
  fail(`query string was not kept on the API reference redirect (${kept.status} ${kept.headers.get('location')})`);
}
// A URL without the site's trailing slash is normalized first, then sent to the English reference.
let hop = await fetch(`${base}/de/api-reference`, { redirect: 'manual' });
if (hop.status !== 308) fail(`/de/api-reference answered ${hop.status}, expected 308`);
else if (new URL(hop.headers.get('location') ?? '', base).pathname === '/de/api-reference/') {
  hop = await fetch(`${base}/de/api-reference/`, { redirect: 'manual' });
  if (hop.status !== 308 || new URL(hop.headers.get('location') ?? '', base).pathname !== '/api-reference/') {
    fail(`slashed /de/api-reference/ did not redirect to English (${hop.status} ${hop.headers.get('location')})`);
  }
} else if (new URL(hop.headers.get('location') ?? '', base).pathname !== '/api-reference/') {
  fail(`/de/api-reference redirected to ${hop.headers.get('location')}`);
}

const missing = await fetch(`${base}/de/not-a-real-page/`, { redirect: 'manual' });
if (missing.status !== 404) fail(`/de/not-a-real-page/ answered ${missing.status}, expected 404`);

for (const path of ['/de/', '/de/esims/overview/', '/ja/authentication/', '/zh-Hant/faq/']) {
  const { status, body } = await text(path);
  if (status !== 200) fail(`${path} answered ${status}`);
  const lang = path.split('/')[1];
  if (body.includes(`/${lang}/api-reference`)) fail(`${path} still links to a localized API reference URL`);
}

const german = await text('/de/esims/overview/');
const englishApiLink = german.body.includes('href="/api-reference') || german.body.includes('\\"/api-reference');
if (!englishApiLink) fail('German eSIM overview does not link to the English API reference');

const partner = await text('/de/guides/partner-integration/');
if (partner.status !== 200) fail(`/de/guides/partner-integration/ answered ${partner.status}, expected the English stand-in`);

const { xml, pages } = await readSitemaps(base);
if (!xml.includes('<sitemapindex')) fail('/sitemap.xml is not a sitemap index');
if (!xml.includes('<loc>https://docs.getroamify.com/sitemaps/en/</loc>')) fail('sitemap index is missing the English urlset');
const english = await text('/sitemaps/en/');
if (english.status !== 200 || !english.type.includes('xml')) fail(`/sitemaps/en/ answered ${english.status} ${english.type}`);
const home = english.body.match(/<url>\s*<loc>https:\/\/docs\.getroamify\.com\/<\/loc>[\s\S]*?<\/url>/);
if (!home) fail('English sitemap has no homepage entry');
else {
  for (const lang of ['en-US', 'de', 'x-default']) {
    if (!home[0].includes(`hreflang="${lang}"`)) fail(`English homepage sitemap entry is missing hreflang ${lang}`);
  }
  if (!home[0].includes('hreflang="en-US" href="https://docs.getroamify.com/"')) {
    fail('English homepage sitemap entry does not point en-US at itself');
  }
  if (!home[0].includes('hreflang="x-default" href="https://docs.getroamify.com/"')) {
    fail('English homepage sitemap entry does not point x-default at itself');
  }
}
const apiEntry = english.body.match(/<url>\s*<loc>https:\/\/docs\.getroamify\.com\/api-reference\/esims\/get-esim\/<\/loc>[\s\S]*?<\/url>/);
if (!apiEntry) fail('English sitemap is missing get-esim');
else if (apiEntry[0].includes('xhtml:link')) fail('API reference sitemap entries should not advertise translations');

const germanSitemap = await text('/sitemaps/de/');
const germanHome = germanSitemap.body.match(/<url>\s*<loc>https:\/\/docs\.getroamify\.com\/de\/<\/loc>[\s\S]*?<\/url>/);
if (!germanHome) fail('German sitemap has no homepage entry');
else if (!germanHome[0].includes('hreflang="en-US" href="https://docs.getroamify.com/"')) {
  fail('German homepage sitemap entry does not point back at the English homepage');
}

function jsonLd(body) {
  const match = body.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch {
    return null;
  }
}

function typesOf(graph) {
  const list = graph?.['@graph'];
  return Array.isArray(list) ? list.map((node) => node['@type']) : [];
}

for (const [path, expected] of [
  ['/', ['TechArticle', 'Organization', 'WebSite']],
  ['/de/', ['TechArticle']],
  ['/affiliate/faq/', ['FAQPage', 'TechArticle']],
  ['/de/faq/', ['FAQPage', 'TechArticle']],
  ['/de/affiliate/faq/', ['FAQPage', 'TechArticle']],
  ['/ja/authentication/', ['TechArticle']],
]) {
  const { status, body } = await text(path);
  if (status !== 200) {
    fail(`${path} answered ${status}`);
    continue;
  }
  const data = jsonLd(body);
  const types = typesOf(data);
  for (const type of expected) if (!types.includes(type)) fail(`${path} JSON-LD is missing ${type}`);
  const article = data?.['@graph']?.find((node) => node['@type'] === 'TechArticle');
  if (path === '/de/') {
    if (article?.inLanguage !== 'de') fail(`/de/ TechArticle inLanguage is ${article?.inLanguage}`);
    if (!String(article?.url).includes('/de/')) fail('/de/ TechArticle URL is not localized');
  }
  if (path === '/ja/authentication/') {
    if (article?.inLanguage !== 'ja') fail(`/ja/authentication/ inLanguage is ${article?.inLanguage}`);
  }
  if (path === '/') {
    if (article?.inLanguage !== 'en-US') fail(`homepage inLanguage is ${article?.inLanguage}`);
  }
}

const standIn = jsonLd(partner.body);
const standInArticle = standIn?.['@graph']?.find((node) => node['@type'] === 'TechArticle');
if (standInArticle?.inLanguage !== 'en-US' || standInArticle?.url !== 'https://docs.getroamify.com/guides/partner-integration/') {
  fail('Untranslated partner page JSON-LD should use the English canonical URL and en-US');
}

let cursor = 0;
async function worker() {
  while (cursor < pages.length) {
    const pathname = pages[cursor++];
    const { status, body } = await text(pathname);
    if (status !== 200) {
      fail(`${pathname} answered ${status}`);
      continue;
    }
    const title = decode(body.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
    if (title.length < 15) fail(`${pathname} title is ${title.length} characters: ${title}`);
    const description = decode(body.match(/<meta[^>]*name="description"[^>]*content="([^"]*)"/)?.[1] ?? body.match(/<meta[^>]*content="([^"]*)"[^>]*name="description"/)?.[1] ?? '');
    if (!description) fail(`${pathname} has no meta description`);
    else if (description.length > 160) fail(`${pathname} description is ${description.length} characters`);
    if (pathname.startsWith('/api-reference/') && (description.length < 110 || description.length > 155)) {
      fail(`${pathname} API description is ${description.length} characters`);
    }
  }
}
await Promise.all(Array.from({ length: 16 }, () => worker()));

if (errors.length) {
  console.error(`[verify-seo] ${errors.length} problem(s):\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`[verify-seo] OK: redirects, sidebar links, sitemap hreflang, JSON-LD, and ${pages.length} titles and descriptions`);
