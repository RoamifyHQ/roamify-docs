import type { MetadataRoute } from 'next';
import { getAiPages } from '@/lib/ai';

export const revalidate = false;

// HTML pages only: the .md copies are noindex alternates. Dates are left out in a shallow clone.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return (await getAiPages()).map((page) => ({
    url: page.url,
    ...(page.lastmod ? { lastModified: page.lastmod } : {}),
  }));
}
