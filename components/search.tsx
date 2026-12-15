'use client';

import {
  SearchDialog,
  SearchDialogClose,
  SearchDialogContent,
  SearchDialogFooter,
  SearchDialogHeader,
  SearchDialogIcon,
  SearchDialogInput,
  SearchDialogList,
  SearchDialogOverlay,
  TagsList,
  TagsListItem,
  type SharedProps,
} from 'fumadocs-ui/components/dialog/search';
import { useI18n } from 'fumadocs-ui/contexts/i18n';
import { useDocsSearch } from 'fumadocs-core/search/client';
import { staticClient } from 'fumadocs-core/search/client/orama-static';
import { useMemo, useState } from 'react';
import { useSiteString } from '@/components/site-strings';
import { defaultLanguage, localizeHref } from '@/lib/i18n';
import { searchTags, type SearchTag } from '@/lib/search-tags';

const from = '/api/search/';

type SearchClient = ReturnType<typeof staticClient>;
type Result = Awaited<ReturnType<SearchClient['search']>>[number];

const translatedPages = new Map<string, Promise<Set<string>>>();

/** The URLs of every page translated into `locale`: a search with no term lists that locale's index. */
function pagesIn(locale: string): Promise<Set<string>> {
  let pages = translatedPages.get(locale);
  if (!pages) {
    const all = staticClient({ locale, from, search: { limit: 100_000 } });
    pages = Promise.resolve(all.search('')).then(
      (items) => new Set(items.filter((item) => item.type === 'page').map((item) => item.url)),
    );
    translatedPages.set(locale, pages);
  }
  return pages;
}

const pathOf = (url: string) => url.replace(/#.*$/, '');

/**
 * Outside English, search the locale's index first, then English for the pages it has no
 * translation of, opened under the locale's prefix so the reader stays in their language.
 */
function localeClient(locale: string, tag: string | undefined): SearchClient {
  const local = staticClient({ locale, tag, from });
  const english = staticClient({ locale: defaultLanguage, tag, from });
  return {
    deps: [locale, tag],
    async search(query) {
      const [own, fallback, translated] = await Promise.all([
        local.search(query),
        english.search(query),
        pagesIn(locale),
      ]);
      const rest: Result[] = [];
      for (const item of fallback) {
        const url = localizeHref(locale, item.url) ?? item.url;
        if (translated.has(pathOf(url))) continue;
        rest.push({ ...item, id: `${defaultLanguage}:${item.id}`, url });
      }
      return [...own, ...rest];
    },
  };
}

const tagLabels: Record<SearchTag, 'site.searchGuides' | 'site.searchApi'> = {
  guides: 'site.searchGuides',
  'api-reference': 'site.searchApi',
};

function TagLabel({ tag }: { tag: SearchTag }) {
  return useSiteString(tagLabels[tag]);
}

/**
 * Search in the browser, over the Orama index that app/api/search prerenders at build time.
 * The trailing slash matches `trailingSlash: true`, so the index loads without a redirect. The pills
 * under the results narrow it to Guides or the API reference; with neither picked, it searches both.
 */
export default function CustomSearchDialog(props: SharedProps) {
  const { locale = defaultLanguage } = useI18n();
  const [tag, setTag] = useState<string | undefined>();
  const client = useMemo(
    () => (locale === defaultLanguage ? staticClient({ locale, tag, from }) : localeClient(locale, tag)),
    [locale, tag],
  );
  const search = useDocsSearch({ client });

  return (
    <SearchDialog {...search} {...props}>
      <SearchDialogOverlay />
      <SearchDialogContent>
        <SearchDialogHeader>
          <SearchDialogIcon />
          <SearchDialogInput />
          <SearchDialogClose />
        </SearchDialogHeader>
        <SearchDialogList />
        <SearchDialogFooter>
          <TagsList tag={tag} onTagChange={setTag} allowClear>
            {searchTags.map((item) => (
              <TagsListItem key={item.value} value={item.value}>
                <TagLabel tag={item.value} />
              </TagsListItem>
            ))}
          </TagsList>
        </SearchDialogFooter>
      </SearchDialogContent>
    </SearchDialog>
  );
}
