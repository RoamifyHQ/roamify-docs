'use client';

import { FrameworkProvider, type Framework } from 'fumadocs-core/framework';
import { RootProvider } from 'fumadocs-ui/provider/base';
import Image from 'next/image';
import Link from 'next/link';
import { useParams, usePathname as useNextPathname, useRouter } from 'next/navigation';
import type { I18nProviderProps } from 'fumadocs-ui/contexts/i18n';
import type { ReactNode } from 'react';
import SearchDialog, { SearchIndexProvider } from '@/components/search';
import { SiteStringsProvider } from '@/components/site-strings';
import { defaultLanguage } from '@/lib/i18n';

const englishPrefix = `/${defaultLanguage}`;

/**
 * The page's path as the reader sees it. proxy.ts rewrites an English URL like /errors/ to
 * /en/errors/, and a page built ahead renders at that inner path, so without this the sidebar, the
 * tabs and the previous and next links would not find the English page in the tree (/errors).
 */
// next/link and next/image, as fumadocs-core/framework/next passes them.
const NextLink = Link as unknown as Framework['Link'];
const NextImage = Image as unknown as Framework['Image'];

function usePathname(): string {
  const pathname = useNextPathname();
  if (pathname === englishPrefix || pathname === `${englishPrefix}/`) return '/';
  return pathname.startsWith(`${englishPrefix}/`) ? pathname.slice(englishPrefix.length) : pathname;
}

/**
 * Dark by default, as the Nextra site was. Search uses the prerendered Orama index. `i18n` sets the
 * language switcher and the interface strings of the page's language.
 */
export function DocsRoot({
  children,
  i18n,
  siteStrings,
  dir,
  hasSearchIndex,
}: {
  children: ReactNode;
  i18n: Omit<I18nProviderProps, 'children'>;
  siteStrings: Record<string, string>;
  dir: 'ltr' | 'rtl';
  /** Whether the page's language has its own search index; English always does. */
  hasSearchIndex: boolean;
}) {
  return (
    <FrameworkProvider usePathname={usePathname} useRouter={useRouter} useParams={useParams} Link={NextLink} Image={NextImage}>
      <RootProvider theme={{ defaultTheme: 'dark' }} search={{ SearchDialog }} i18n={i18n} dir={dir}>
        <SearchIndexProvider value={hasSearchIndex}>
          <SiteStringsProvider value={siteStrings}>{children}</SiteStringsProvider>
        </SearchIndexProvider>
      </RootProvider>
    </FrameworkProvider>
  );
}
