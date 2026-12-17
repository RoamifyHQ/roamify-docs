import 'server-only';
import { getAiPages, pageLastmod } from './ai';
import { defaultLanguage, htmlLangOf, languages, localePath } from './i18n';
import { siteUrl } from './shared';
import { realPages, translationsOf } from './source';

export type SitemapEntry = {
  loc: string;
  lastmod?: string;
  alternates?: Record<string, string>;
};

const urlOf = (lang: string, slugs: string[]) =>
  siteUrl + localePath(lang, slugs.length ? `/${slugs.join('/')}/` : '/');

function alternatesFor(slugs: string[]): Record<string, string> | undefined {
  const translated = translationsOf(slugs);
  if (translated.length <= 1) return undefined;
  const links: Record<string, string> = {};
  for (const lang of translated) links[htmlLangOf(lang)] = urlOf(lang, slugs);
  links['x-default'] = urlOf(defaultLanguage, slugs);
  return links;
}

/** One locale's sitemap rows. English includes the API reference. Other locales include real translations only. */
export async function sitemapEntries(lang: string): Promise<SitemapEntry[]> {
  if (lang === defaultLanguage) {
    return (await getAiPages()).map((page) => ({
      loc: page.url,
      ...(page.lastmod ? { lastmod: page.lastmod } : {}),
      alternates: alternatesFor(page.page.slugs),
    }));
  }
  return realPages()
    .filter((page) => page.locale === lang)
    .map((page) => {
      const lastmod = pageLastmod(`content/docs/${page.path}`);
      return {
        loc: urlOf(lang, page.slugs),
        ...(lastmod ? { lastmod } : {}),
        alternates: alternatesFor(page.slugs),
      };
    });
}

export function latestLastmod(entries: SitemapEntry[]): string | undefined {
  return entries
    .map((entry) => entry.lastmod)
    .filter((date): date is string => !!date)
    .sort()
    .at(-1);
}

function escapeXml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

export function renderUrlset(entries: SitemapEntry[]): string {
  const urls = entries.map((entry) => {
    const links = entry.alternates
      ? Object.entries(entry.alternates)
          .map(
            ([hreflang, href]) =>
              `    <xhtml:link rel="alternate" hreflang="${escapeXml(hreflang)}" href="${escapeXml(href)}" />`,
          )
          .join('\n')
      : '';
    return ['  <url>', `    <loc>${escapeXml(entry.loc)}</loc>`, entry.lastmod ? `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : '', links, '  </url>']
      .filter(Boolean)
      .join('\n');
  });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

export function renderSitemapIndex(items: { loc: string; lastmod?: string }[]): string {
  const body = items.map((item) =>
    ['  <sitemap>', `    <loc>${escapeXml(item.loc)}</loc>`, item.lastmod ? `    <lastmod>${escapeXml(item.lastmod)}</lastmod>` : '', '  </sitemap>']
      .filter(Boolean)
      .join('\n'),
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...body,
    '</sitemapindex>',
    '',
  ].join('\n');
}

export function sitemapLanguages(): readonly string[] {
  return languages;
}
