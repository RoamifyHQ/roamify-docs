import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Banner } from 'fumadocs-ui/components/banner';
import { notFound } from 'next/navigation';
import { DocsRoot } from '@/components/docs-root';
import { WebMCP } from '@/components/webmcp';
import { dirOf, htmlLangOf, i18n, isLanguage, languages } from '@/lib/i18n';
import { localeItems, uiOf } from '@/lib/i18n/ui';
import { isTranslated, source } from '@/lib/source';
import { appDescription, appName, siteUrl } from '@/lib/shared';
import '@fontsource-variable/inter';
import '../global.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: appName, template: '%s | Roamify' },
  description: appDescription,
  abstract: appDescription,
  referrer: 'origin-when-cross-origin',
  twitter: {
    site: '@RoamifyHQ',
    creator: '@RoamifyHQ',
    title: appName,
    description: appDescription,
    images: `${siteUrl}/logo.webp`,
  },
  authors: [{ name: appName, url: 'https://www.getroamify.com' }],
  robots: 'follow, index',
  keywords: [
    'eSIM API',
    'eSIM integration',
    'eSIM technology',
    'eSIM developer tools',
    'eSIM API documentation',
    'eSIM API solutions',
    'eSIM API provider',
    'eSIM API for developers',
    'eSIM API integration',
    'eSIM API platform',
    'eSIM API services',
    'eSIM API features',
    'eSIM API benefits',
    'eSIM API pricing',
    'eSIM API support',
    'eSIM API tutorial',
    'eSIM API examples',
    'eSIM API use cases',
    'eSIM API implementation',
    'eSIM API guide',
    'Roamify eSIM API',
    'Roamify eSIM API documentation',
  ],
  classification: 'Travel eSIM API',
  category: 'eSIM API',
  creator: 'Roamify - eSIM Phone & Internet',
  publisher: 'Roamify - eSIM Phone & Internet',
  openGraph: {
    type: 'website',
    url: siteUrl,
    siteName: appName,
    images: `${siteUrl}/logo.webp`,
  },
};

// English and each language with at least one real translation are built ahead. Every other
// language renders on its first visit: the page route needs a page for each language it is given
// here, or Next builds none of them.
export function generateStaticParams() {
  return languages
    .filter((lang) => lang === i18n.defaultLanguage || source.getPages(lang).some(isTranslated))
    .map((lang) => ({ lang }));
}

/** The root layout of every language: English at /, the others under /<lang>/ (see proxy.ts). */
export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLanguage(lang)) notFound();
  const strings = uiOf(lang);
  const siteStrings = Object.fromEntries(Object.entries(strings).filter(([key]) => key.startsWith('site.')));

  return (
    <html lang={htmlLangOf(lang)} dir={dirOf(lang)} suppressHydrationWarning>
      <head>
        <link rel="ai-catalog" type="application/json" href="/.well-known/ai-catalog.json" />
      </head>
      <body className="flex min-h-screen flex-col">
        <DocsRoot
          i18n={{
            locale: lang,
            defaultLanguage: i18n.defaultLanguage,
            hideLocale: i18n.hideLocale,
            translations: strings,
            locales: localeItems,
          }}
          siteStrings={siteStrings}
          dir={dirOf(lang)}
          hasSearchIndex={lang === i18n.defaultLanguage || source.getPages(lang).some(isTranslated)}
        >
          <Banner id="roamify-banner-key">{strings['site.banner']}</Banner>
          {children}
          <WebMCP />
        </DocsRoot>
      </body>
    </html>
  );
}
