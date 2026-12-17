// Reads /sitemap.xml. When that file is a sitemap index, follows each child sitemap and
// returns the page URLs plus the raw XML of every file.

export async function readSitemaps(base) {
  const root = base.replace(/\/+$/, '');

  async function read(pathname) {
    const response = await fetch(root + pathname);
    if (!response.ok) throw new Error(`${root}${pathname} answered ${response.status}`);
    const xml = await response.text();
    if (!xml.includes('<sitemapindex')) return [xml];
    const children = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
    const parts = [xml];
    for (const child of children) parts.push(...(await read(child)));
    return parts;
  }

  const parts = await read('/sitemap.xml');
  const xml = parts.join('\n');
  const pages = [...xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  return { xml, pages };
}
