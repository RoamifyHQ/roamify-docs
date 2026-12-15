import 'server-only';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { Folder, Node } from 'fumadocs-core/page-tree';
import { site } from '../site.config.mjs';
import { describe, extractFaq, mdxToMarkdown } from './markdown';
import { renderOperationMarkdown } from './openapi-markdown';
import { canonicalUrl, markdownPath, markdownUrl, routeOf, siteUrl } from './shared';
import { englishPages, source, type DocsPage } from './source';

// Everything Roamify publishes for AI systems (the .md copy of each page, llms.txt, llms-full.txt, ai.txt,
// the JSON-LD and the sitemap) is built from this one list, so they cannot drift apart.

/** public/openapi.json is hand-maintained; it is advertised only while it exists. */
export const hasOpenApi = existsSync(join(process.cwd(), 'public/openapi.json'));

// In a shallow clone (as in most CI) every file would share the checkout date, so dates are left out.
const hasGitHistory = (() => {
  try {
    const run = (...args: string[]) =>
      execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return run('rev-parse', '--is-inside-work-tree') === 'true' && run('rev-parse', '--is-shallow-repository') !== 'true';
  } catch {
    return false;
  }
})();

/** Last change to public/openapi.json, the "last updated" date of every API reference page. */
const specLastmod = (() => {
  if (!hasGitHistory) return null;
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', 'public/openapi.json'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return out || null;
  } catch {
    return null;
  }
})();

type Change = { status: string; path: string; from?: string };

/**
 * Git history of the docs pages, newest commit first. It covers src/content too, where the pages
 * lived before Fumadocs, so a page's date can follow it across moves.
 */
const pageHistory = (() => {
  if (!hasGitHistory) return [];
  try {
    const out = execFileSync(
      'git',
      ['-c', 'core.quotepath=off', 'log', '-M', '--format=commit:%cs', '--name-status', '--', 'content/docs', 'src/content'],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 },
    );
    const commits: { date: string; changes: Change[] }[] = [];
    for (const line of out.split('\n')) {
      if (line.startsWith('commit:')) commits.push({ date: line.slice(7), changes: [] });
      else if (line && commits.length) {
        const [status, a, b] = line.split('\t');
        commits.at(-1)!.changes.push(b ? { status, path: b, from: a } : { status, path: a });
      }
    }
    return commits;
  } catch {
    return [];
  }
})();

/**
 * When a page's text last changed. A pure move (git's R100) is not a change, so moving pages into a
 * new folder keeps their dates; the search goes on under the old path.
 */
export function pageLastmod(file: string): string | null {
  let path = file;
  for (const commit of pageHistory) {
    const change = commit.changes.find((c) => c.path === path);
    if (!change) continue;
    if (change.status === 'R100' && change.from) {
      path = change.from;
      continue;
    }
    return change.status === 'D' ? null : commit.date;
  }
  return null;
}

/** The first sentence of a description, on one line, for API reference pages. */
function shortDescription(description: unknown): string {
  if (typeof description !== 'string') return '';
  const line = description.split(/\n\s*\n/)[0]?.replace(/\s+/g, ' ').trim() ?? '';
  const sentence = /^.*?[.!?](?=\s|$)/.exec(line)?.[0] ?? line;
  return sentence.length > 200 ? `${sentence.slice(0, 197)}...` : sentence;
}

export interface Breadcrumb {
  name: string;
  url: string;
}

export interface AiPage {
  page: DocsPage;
  route: string;
  title: string;
  description: string;
  url: string;
  mdUrl: string;
  mdPath: string;
  lastmod: string | null;
  breadcrumbs: Breadcrumb[];
  markdown: string;
  tokens: number;
  faq?: { question: string; answer: string }[];
}

/** Pages in sidebar order, with the folders above each one. */
function ordered(): { page: DocsPage; parents: Folder[] }[] {
  const out: { page: DocsPage; parents: Folder[] }[] = [];
  const seen = new Set<string>();
  const visit = (nodes: Node[], parents: Folder[]) => {
    for (const node of nodes) {
      if (node.type === 'page') {
        const page = source.getNodePage(node);
        if (page && !seen.has(page.url)) {
          seen.add(page.url);
          out.push({ page, parents });
        }
      } else if (node.type === 'folder') {
        if (node.index) visit([node.index], [...parents, node]);
        visit(node.children, [...parents, node]);
      }
    }
  };
  visit(source.getPageTree().children, []);
  // Pages left out of every meta.json still get their files.
  for (const page of englishPages()) if (!seen.has(page.url)) out.push({ page, parents: [] });
  return out;
}

async function build(): Promise<AiPage[]> {
  return Promise.all(
    ordered().map(async ({ page, parents }) => {
      const route = routeOf(page.slugs);
      const title = page.data.title;
      const content =
        page.type === 'openapi'
          ? renderOperationMarkdown(page.data)
          : mdxToMarkdown(await page.data.getText('raw'));
      const description =
        page.type === 'openapi'
          ? shortDescription(page.data.description) || describe(content, title, site.name)
          : page.data.description || describe(content, title, site.name);
      const lastmod =
        page.type === 'openapi' ? specLastmod : pageLastmod(`content/docs/${page.path}`);
      const url = canonicalUrl(page.slugs);

      const breadcrumbs: Breadcrumb[] = [{ name: 'Home', url: `${siteUrl}/` }];
      let acc: string[] = [];
      for (const folder of parents) {
        const segment = page.slugs[acc.length];
        if (!segment) break;
        acc = [...acc, segment];
        if (source.getPage([...acc, 'overview'])) {
          breadcrumbs.push({
            name: typeof folder.name === 'string' ? folder.name : segment,
            url: canonicalUrl([...acc, 'overview']),
          });
        }
      }
      if (route !== '') breadcrumbs.push({ name: title, url });

      const markdown =
        `# ${title}\n\n> ${description}\n\nCanonical: ${url}\n` +
        (lastmod ? `Last updated: ${lastmod}\n` : '') +
        `\n${content}\n`;

      return {
        page,
        route,
        title,
        description,
        url,
        mdUrl: markdownUrl(page.slugs),
        mdPath: markdownPath(page.slugs),
        lastmod,
        breadcrumbs,
        markdown,
        tokens: Math.ceil(markdown.length / 4),
        ...(route === 'faq' ? { faq: extractFaq(content) } : {}),
      };
    }),
  );
}

let cache: Promise<AiPage[]> | undefined;

/** Every page with its Markdown copy and metadata. Cached in production only, so edits show in dev. */
export function getAiPages(): Promise<AiPage[]> {
  if (process.env.NODE_ENV !== 'production') return build();
  cache ??= build();
  return cache;
}

export async function getAiPage(slugs: string[]): Promise<AiPage | undefined> {
  const route = routeOf(slugs);
  return (await getAiPages()).find((p) => p.route === route);
}

export async function latestUpdate(): Promise<string | undefined> {
  return (await getAiPages())
    .map((p) => p.lastmod)
    .filter((d): d is string => !!d)
    .sort()
    .at(-1);
}

export const textHeaders = (contentType: string): HeadersInit => ({
  'Content-Type': contentType,
  'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
  'Access-Control-Allow-Origin': '*',
});
