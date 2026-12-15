import 'server-only';

import { createFromSource } from 'fumadocs-core/search/server';
import type { StructuredData } from 'fumadocs-core/mdx-plugins/remark-structure';
import { pageSearchTag } from './search-tags';
import type { Language } from './i18n';
import { isTranslated, realPages, source } from './source';

async function structuredDataOf(page: {
  data: {
    title?: string;
    structuredData?: StructuredData | (() => Promise<StructuredData>);
    load?: () => Promise<{ structuredData?: StructuredData }>;
  };
}): Promise<StructuredData> {
  const { data } = page;
  if (data.structuredData) {
    return typeof data.structuredData === 'function' ? await data.structuredData() : data.structuredData;
  }
  if (typeof data.load === 'function') {
    const loaded = await data.load();
    if (loaded.structuredData) return loaded.structuredData;
  }
  throw new Error(`Cannot find structured data for search index: ${data.title ?? 'unknown page'}`);
}

/**
 * An `<Accordion title id>` has no heading, so its title would not be searchable: add each one as
 * a heading of the page, so a search for an FAQ question finds it and opens /faq/#its-id.
 */
async function withAccordionTitles(
  page: { data: { getText?: (type: 'raw') => Promise<string> } },
  data: StructuredData,
): Promise<StructuredData> {
  if (typeof page.data.getText !== 'function') return data;
  const raw = await page.data.getText('raw');
  const headings = [...raw.matchAll(/<Accordion\s([^>]*)>/g)].flatMap(([, attrs]) => {
    const title = attrs.match(/title=["']([^"']+)["']/)?.[1];
    const id = attrs.match(/\bid=["']([^"']+)["']/)?.[1];
    return title && id ? [{ id, content: title }] : [];
  });
  return headings.length ? { ...data, headings: [...data.headings, ...headings] } : data;
}

/**
 * The search language of each locale: its own tokenizer where the engine has one, word segmentation
 * (`multilingual`, the browser's Intl.Segmenter) for scripts written without spaces, so a search in
 * Chinese, Japanese or Thai finds single words, and English rules for the rest.
 * https://docs.orama.com/docs/orama-js/supported-languages
 */
const oramaLanguages: Partial<Record<Language, string>> = {
  ar: 'arabic',
  cs: 'czech',
  da: 'danish',
  de: 'german',
  el: 'greek',
  es: 'spanish',
  fi: 'finnish',
  fr: 'french',
  hi: 'indian',
  hy: 'armenian',
  id: 'indonesian',
  it: 'italian',
  ja: 'multilingual',
  ko: 'multilingual',
  nl: 'dutch',
  no: 'norwegian',
  pt: 'portuguese',
  ro: 'romanian',
  ru: 'russian',
  sr: 'serbian',
  sv: 'swedish',
  th: 'multilingual',
  tr: 'turkish',
  uk: 'ukrainian',
  vi: 'vietnamese',
  zh: 'multilingual',
  'zh-Hant': 'multilingual',
};

const localeMap = Object.fromEntries(
  source._i18n!.languages.map((lang) => [lang, oramaLanguages[lang as Language] ?? 'english']),
) as Record<string, 'english'>;

/**
 * The pages to index: English, plus real translations only. `source.getPages()` also returns an
 * English copy of every page under each locale that has no translation of it, and indexing those
 * would repeat the English index 53 times.
 */
const indexedSource = { ...source, getPages: realPages } as typeof source;

/**
 * One Orama index per locale, shared by the search dialog (/api/search/ for English, /api/search/<lang>/ for the others) and the docs MCP server,
 * which searches English. Each page is tagged Guides or API reference, so search can filter by either.
 */
export const searchServer = createFromSource(indexedSource, {
  localeMap,
  async buildIndex(page) {
    const description = typeof page.data.description === 'string' ? page.data.description : undefined;
    return {
      id: page.url,
      title: page.data.title ?? page.url,
      description,
      url: page.url,
      structuredData: await withAccordionTitles(
        page as Parameters<typeof withAccordionTitles>[0],
        await structuredDataOf(page as Parameters<typeof structuredDataOf>[0]),
      ),
      tag: pageSearchTag(page),
    };
  },
});

/** The languages that have their own search index: English and each one with a real translation. */
export function searchLanguages(): string[] {
  return source._i18n!.languages.filter(
    (lang) => lang === source._i18n!.defaultLanguage || source.getPages(lang).some(isTranslated),
  );
}

/**
 * The exported index of one language, in the shape the static search client reads. The full export
 * holds every language (about 2 MB each), so the dialog fetches only the ones it needs.
 *
 * For an i18n source, `export()` returns `{ type: 'i18n', data: { <locale>: <raw index> } }`, and
 * `staticClient({ locale })` reads `data[locale]`, so keeping one locale in that same shape is
 * enough for the client.
 */
export async function searchIndexOf(lang: string): Promise<Response> {
  const exported = (await searchServer.export()) as { type: string; data: Record<string, unknown> };
  return Response.json({ type: exported.type, data: { [lang]: exported.data[lang] } });
}
