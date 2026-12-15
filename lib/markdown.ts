// Turns the MDX source of a page into clean Markdown for AI agents: the `.md` copy of every page,
// llms-full.txt and "Copy page". Components become plain Markdown: a Callout becomes a quote, a group
// of code-block tabs becomes labelled code blocks, an ImageZoom becomes an image, an Accordion becomes a
// `###` question with its answer under it, and a Card becomes a list link.

import { siteUrl } from './shared';

const absoluteUrl = (path: string) => {
  const [p, hash] = path.split('#');
  // Pages get a trailing slash; files such as /openapi.json keep their own path.
  const clean = p === '/' || /\.[a-z0-9]+$/i.test(p) ? p : p.replace(/\/?$/, '/');
  return `${siteUrl}${clean}${hash ? `#${hash}` : ''}`;
};

const rewriteInline = (line: string) =>
  line
    .replace(
      /<ImageZoom\s[^>]*?src=\{?["']([^"']+)["']\}?[^>]*?alt=\{?["']([^"']*)["']\}?[^>]*?\/>/g,
      '![$2]($1)',
    )
    .replace(/\]\((\/[^)\s]*)\)/g, (_, p: string) => `](${absoluteUrl(p)})`);

/** Leading tabs count as four spaces, so mixed indentation measures the same. */
const expandTabs = (l: string) => l.replace(/^[ \t]+/, (ws) => ws.replace(/\t/g, '    '));

const stripIndent = (lines: string[]) => {
  const expanded = lines.map(expandTabs);
  const indents = expanded.filter((l) => l.trim()).map((l) => l.match(/^ */)![0].length);
  const min = indents.length ? Math.min(...indents) : 0;
  return expanded.map((l) => l.slice(min));
};

export function stripFrontmatter(source: string): string {
  return source.replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---\n/, '');
}

const calloutLabel: Record<string, string> = {
  warn: 'Warning',
  warning: 'Warning',
  error: 'Error',
  success: 'Note',
  idea: 'Tip',
  info: 'Note',
};

export function mdxToMarkdown(source: string): string {
  const lines = stripFrontmatter(source).split('\n');
  const out: string[] = [];
  let fence: string | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const opening = line.match(/^(\s*)(`{3,})(\S*)(.*)$/);
    if (fence === null && opening) {
      const tab = opening[4].match(/\btab=["']([^"']+)["']/)?.[1];
      // Code-block tabs: label each block, and keep only the language in the info string.
      if (tab) out.push('', `**${tab}**`, '');
      out.push(`${opening[1]}${opening[2]}${opening[3]}`);
      fence = opening[2];
      continue;
    }
    if (fence !== null) {
      out.push(line);
      if (line.trim() === fence) fence = null;
      continue;
    }
    if (/^(import|export)\s/.test(line)) continue;

    // <Callout type="warn"> ... </Callout>
    const oneLine = line.match(/^\s*<Callout([^>]*)>(.*)<\/Callout>\s*$/);
    const open = line.match(/^\s*<Callout([^>]*)>\s*$/);
    if (oneLine || open) {
      const type = (oneLine ?? open)![1].match(/type=["'](\w+)["']/)?.[1] ?? 'info';
      let body: string[] = [];
      if (oneLine) body = [oneLine[2]];
      else {
        for (i++; i < lines.length && !/^\s*<\/Callout>\s*$/.test(lines[i]); i++) body.push(lines[i]);
      }
      const label = calloutLabel[type] ?? 'Note';
      const text = stripIndent(body).map(rewriteInline);
      out.push('', ...text.map((l, n) => `> ${n === 0 ? `**${label}:** ` : ''}${l}`.trimEnd()), '');
      continue;
    }

    // <Accordions> and <Cards> only group their children.
    if (/^\s*<\/?(Accordions|Cards)(\s[^>]*)?>\s*$/.test(line) || /^\s*<\/Accordion>\s*$/.test(line)) continue;
    // <Accordion title="Question?" id="question"> becomes the `### Question?` heading of the FAQ.
    const accordion = line.match(/^\s*<Accordion\s[^>]*?title=["']([^"']+)["'][^>]*>\s*$/);
    if (accordion) {
      out.push('', `### ${accordion[1]}`, '');
      continue;
    }
    // <Card title="Title" href="/path">Description</Card> becomes `- [Title](url): Description`.
    const card = line.match(/^\s*<Card\s([^>]*)>(.*)<\/Card>\s*$/);
    if (card) {
      const title = card[1].match(/title=["']([^"']+)["']/)?.[1] ?? '';
      const href = card[1].match(/href=["']([^"']+)["']/)?.[1];
      const link = href ? `[${title}](${href})` : title;
      out.push(rewriteInline(`- ${link}${card[2].trim() ? `: ${card[2].trim()}` : ''}`));
      continue;
    }

    // A custom heading id, `## 1. Title [#1-title]`, is Fumadocs syntax: drop it.
    out.push(rewriteInline(line.replace(/^(#{1,6}\s.*?)\s*\[#[^\]\s]+\]\s*$/, '$1')));
  }
  return dropTableOfContents(out.join('\n')).replace(/\n{3,}/g, '\n\n').trim();
}

// The in-page "Table of Contents" list only links to anchors; it costs tokens and adds nothing.
// Only the list itself is dropped: anything else between it and the next heading is kept.
function dropTableOfContents(md: string): string {
  const out: string[] = [];
  let skipping = false;
  for (const line of md.split('\n')) {
    if (/^##\s+Table of Contents\s*$/i.test(line)) {
      skipping = true;
      continue;
    }
    if (skipping) {
      const isListEntry = /^\s*([-*+]|\d+\.)\s/.test(line);
      if (isListEntry || !line.trim()) continue;
      skipping = false;
    }
    out.push(line);
  }
  return out.join('\n');
}

/** Markdown without links, emphasis or code marks, on one line. */
export const plain = (s: string) =>
  s
    .replace(/!\[[^\]]*]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)]\([^)]*\)/g, '$1')
    .replace(/[`*_]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** A description from the first paragraph, for pages without a `description` in their frontmatter. */
export function describe(markdown: string, title: string, siteName: string): string {
  const para: string[] = [];
  for (const line of markdown.split('\n')) {
    const t = line.trim();
    if (!t) {
      if (para.length) break;
      continue;
    }
    const skip = /^(#|[-*+]\s|\d+\.\s|>|\||```|!\[|<)/.test(t);
    if (skip) {
      if (para.length) break;
      continue;
    }
    para.push(t);
  }
  let text = plain(para.join(' '));
  if (text.length < 40) return `${title}. Part of the ${siteName} documentation.`;
  if (text.length > 220) {
    const sentence = text.match(/^(.{40,220}?[.!?])(\s|$)/);
    text = sentence ? sentence[1] : `${text.slice(0, 217).replace(/\s+\S*$/, '')}...`;
  }
  return text;
}

/** Questions and answers of the FAQ page: every `###` heading and the text under it. */
export function extractFaq(markdown: string): { question: string; answer: string }[] {
  const items: { question: string; answer: string[] }[] = [];
  let current: { question: string; answer: string[] } | null = null;
  for (const line of markdown.split('\n')) {
    const q = line.match(/^###\s+(.+?)\s*$/);
    if (q) {
      if (current) items.push(current);
      current = { question: plain(q[1]), answer: [] };
    } else if (/^#{1,2}\s/.test(line)) {
      if (current) items.push(current);
      current = null;
    } else if (current && line.trim()) current.answer.push(line.trim());
  }
  if (current) items.push(current);
  return items
    .map((i) => ({ question: i.question, answer: plain(i.answer.join(' ')) }))
    .filter((i) => i.answer);
}
