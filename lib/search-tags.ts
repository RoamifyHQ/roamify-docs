import { apiReferenceFolder } from './shared';

export type SearchTag = 'guides' | 'api-reference';

/** Filters in the search dialog, the same split as the Guides and API reference sidebar tabs. */
export const searchTags: { value: SearchTag; label: string }[] = [
  { value: 'guides', label: 'Guides' },
  { value: 'api-reference', label: 'API reference' },
];

export function pageSearchTag(page: { type?: string; slugs: string[] }): SearchTag {
  return page.type === 'openapi' || page.slugs[0] === apiReferenceFolder ? 'api-reference' : 'guides';
}
