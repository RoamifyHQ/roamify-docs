import { renderSitemapIndex, latestLastmod, sitemapEntries, sitemapLanguages } from '@/lib/sitemap-xml';
import { siteUrl } from '@/lib/shared';

export const dynamic = 'force-static';
export const revalidate = false;

const headers = {
  'Content-Type': 'application/xml; charset=utf-8',
  'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
};

/** Sitemap index. Each locale is its own urlset, so the file stays small and English hreflang can be complete. */
export async function GET() {
  const items = await Promise.all(
    sitemapLanguages().map(async (lang) => {
      const entries = await sitemapEntries(lang);
      const lastmod = latestLastmod(entries);
      return { loc: `${siteUrl}/sitemaps/${lang}/`, ...(lastmod ? { lastmod } : {}) };
    }),
  );
  return new Response(renderSitemapIndex(items), { headers });
}
