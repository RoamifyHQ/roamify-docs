import { createFromSource } from 'fumadocs-core/search/server';
import { source } from '@/lib/source';

// A prerendered Orama index, read by the search dialog in the browser.
export const revalidate = false;

export const { staticGET: GET } = createFromSource(source, {
  // https://docs.orama.com/docs/orama-js/supported-languages
  language: 'english',
});
