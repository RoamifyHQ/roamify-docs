import 'server-only';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { siteUrl } from './shared';

export interface ChangelogEntry {
  title: string;
  /** YYYY-MM-DD: the entry's own date, or the first of its month when it gives none. */
  date: string;
  /** The entry as HTML, with absolute links. */
  html: string;
  /** Link to the entry's month on the changelog page. */
  link: string;
}

const months = [
  'january', 'february', 'march', 'april', 'may', 'june',
  'july', 'august', 'september', 'october', 'november', 'december',
];

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const absolute = (href: string) => (href.startsWith('/') ? `${siteUrl}${href}` : href);

/** Inline Markdown (links, code, bold) to HTML, which is all the changelog uses. */
function inlineHtml(markdown: string): string {
  return escapeHtml(markdown)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text: string, href: string) => `<a href="${absolute(href)}">${text}</a>`)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}

/**
 * The entries of content/docs/(guides)/changelog.mdx, newest first: each bullet under a
 * `## Month YYYY` heading, titled by its bold lead (`**2026-11-08: Refunds.**`).
 */
export function changelogEntries(): ChangelogEntry[] {
  const file = join(process.cwd(), 'content/docs/(guides)/changelog.mdx');
  const lines = readFileSync(file, 'utf8').split('\n');
  const entries: ChangelogEntry[] = [];
  let month: { date: string; anchor: string } | null = null;

  for (const line of lines) {
    const heading = line.match(/^##\s+([A-Za-z]+)\s+(\d{4})\s*$/);
    if (heading) {
      const index = months.indexOf(heading[1].toLowerCase());
      month = index < 0 ? null : {
        date: `${heading[2]}-${String(index + 1).padStart(2, '0')}-01`,
        anchor: `${heading[1].toLowerCase()}-${heading[2]}`,
      };
      continue;
    }
    const bullet = line.match(/^-\s+(.*)$/);
    if (!bullet || !month) continue;

    const lead = bullet[1].match(/^\*\*(?:(\d{4}-\d{2}-\d{2}):?\s*)?([^*]*)\*\*\s*(.*)$/);
    const date = lead?.[1] ?? month.date;
    const title = (lead?.[2] ?? '').replace(/[.:]\s*$/, '').trim() || `Changes on ${date}`;
    const body = lead ? lead[3] : bullet[1];
    entries.push({ title, date, html: `<p>${inlineHtml(body)}</p>`, link: `${siteUrl}/changelog/#${month.anchor}` });
  }
  return entries.sort((a, b) => b.date.localeCompare(a.date));
}
