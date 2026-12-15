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
      structuredData: await structuredDataOf(page as Parameters<typeof structuredDataOf>[0]),
      tag: pageSearchTag(page),
    };
  },
});
