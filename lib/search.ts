import 'server-only';

import { createFromSource } from 'fumadocs-core/search/server';
import type { StructuredData } from 'fumadocs-core/mdx-plugins/remark-structure';
import { pageSearchTag } from './search-tags';
import { source } from './source';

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
 * One Orama index, shared by the search dialog (/api/search/), Ask AI and the docs MCP server.
 * Each page is tagged Guides or API reference, so search can filter by either.
 */
export const searchServer = createFromSource(source, {
  // https://docs.orama.com/docs/orama-js/supported-languages
  language: 'english',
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
