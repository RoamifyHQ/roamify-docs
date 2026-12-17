import { notFound } from 'next/navigation';
import { isLanguage } from '@/lib/i18n';
import { renderUrlset, sitemapEntries, sitemapLanguages } from '@/lib/sitemap-xml';

export const dynamic = 'force-static';
export const revalidate = false;

const headers = {
  'Content-Type': 'application/xml; charset=utf-8',
  'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
};

export function generateStaticParams() {
  return sitemapLanguages().map((lang) => ({ lang }));
}

export async function GET(_request: Request, context: { params: Promise<{ lang: string }> }) {
  const { lang } = await context.params;
  if (!isLanguage(lang)) notFound();
  return new Response(renderUrlset(await sitemapEntries(lang)), { headers });
}
