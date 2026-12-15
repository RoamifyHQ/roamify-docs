import { changelogEntries } from '@/lib/changelog';
import { appName, siteUrl } from '@/lib/shared';

// An RSS feed of the changelog at /changelog/rss.xml, built at build time.
export const revalidate = false;

const xml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const rfc822 = (date: string) => new Date(`${date}T00:00:00Z`).toUTCString();

export function GET() {
  const entries = changelogEntries();
  const items = entries
    .map(
      (entry) => `    <item>
      <title>${xml(entry.title)}</title>
      <link>${xml(entry.link)}</link>
      <guid isPermaLink="false">${xml(`${entry.date}-${entry.title}`)}</guid>
      <pubDate>${rfc822(entry.date)}</pubDate>
      <description>${xml(entry.html)}</description>
    </item>`,
    )
    .join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(`${appName} changelog`)}</title>
    <link>${siteUrl}/changelog/</link>
    <atom:link href="${siteUrl}/changelog/rss.xml" rel="self" type="application/rss+xml" />
    <description>New modules, endpoints and webhook events in the Roamify eSIM API documentation.</description>
    <language>en</language>
${entries[0] ? `    <lastBuildDate>${rfc822(entries[0].date)}</lastBuildDate>\n` : ''}${items}
  </channel>
</rss>
`;
  return new Response(body, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
