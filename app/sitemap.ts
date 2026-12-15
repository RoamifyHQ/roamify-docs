import type { MetadataRoute } from 'next';
import { getAiPages, pageLastmod } from '@/lib/ai';
import { defaultLanguage, htmlLangOf, localePath } from '@/lib/i18n';
import { siteUrl } from '@/lib/shared';
import { realPages, translationsOf } from '@/lib/source';

export const revalidate = false;

const urlOf = (lang: string, slugs: string[]) =>
  siteUrl + localePath(lang, slugs.length ? `/${slugs.join('/')}/` : '/');

// HTML pages only: the .md copies are noindex alternates. Dates are left out in a shallow clone.
// English entries come first, as before; then each real translation, with every language of
// that page as an hreflang alternate. Untranslated (English fallback) pages are left out.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const english: MetadataRoute.Sitemap = (await getAiPages()).map((page) => ({
    url: page.url,
    ...(page.lastmod ? { lastModified: page.lastmod } : {}),
  }));

  const translated: MetadataRoute.Sitemap = realPages()
    .filter((page) => page.locale !== undefined && page.locale !== defaultLanguage)
    .map((page) => {
      const lastmod = pageLastmod(`content/docs/${page.path}`);
      const languages: Record<string, string> = {};
      for (const lang of translationsOf(page.slugs)) languages[htmlLangOf(lang)] = urlOf(lang, page.slugs);
      languages['x-default'] = urlOf(defaultLanguage, page.slugs);
      return {
        url: urlOf(page.locale!, page.slugs),
        ...(lastmod ? { lastModified: lastmod } : {}),
        alternates: { languages },
      };
    });

  return [...english, ...translated];
}
