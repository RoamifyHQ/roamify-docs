import type { Folder, Node, Root } from 'fumadocs-core/page-tree';
import { defaultLanguage, localePath } from './i18n';
import { siteUrl } from './shared';
import { pageTree, source } from './source';

export type Crumb = { name: string; url: string };

function urlOf(lang: string, slugs: string[]): string {
  const path = slugs.length ? `/${slugs.join('/')}/` : '/';
  return `${siteUrl}${localePath(lang, path)}`;
}

function norm(url: string): string {
  return url.length > 1 && url.endsWith('/') ? url.slice(0, -1) : url || '/';
}

function labelOf(name: unknown, fallback: string): string {
  return typeof name === 'string' && name.trim() ? name : fallback;
}

function trail(tree: Root, url: string): Folder[] {
  const target = norm(url);
  const walk = (nodes: Node[], parents: Folder[]): Folder[] | undefined => {
    for (const node of nodes) {
      switch (node.type) {
        case 'page':
          if (norm(node.url) === target) return parents;
          break;
        case 'folder': {
          if (node.index && norm(node.index.url) === target) return parents;
          const found = walk(node.children, [...parents, node]);
          if (found) return found;
          break;
        }
        case 'separator':
          break;
        default: {
          const unreachable: never = node;
          return unreachable;
        }
      }
    }
    return undefined;
  };
  return walk(tree.children, []) ?? [];
}

/**
 * Breadcrumbs for one page. English uses "Home", matching the English JSON-LD. Other languages use
 * the translated name of the docs home page. A folder is included only when it has an overview page,
 * the same rule as the English files for AI agents.
 */
export function breadcrumbsFor(lang: string, slugs: string[], title: string): Crumb[] {
  const homePage = source.getPage([], lang);
  const homeData = homePage?.data;
  const translatedHome =
    homeData && 'sidebarTitle' in homeData && homeData.sidebarTitle ? homeData.sidebarTitle : homeData?.title;
  const homeName = lang === defaultLanguage ? 'Home' : (translatedHome ?? 'Home');
  const crumbs: Crumb[] = [{ name: homeName, url: urlOf(lang, []) }];
  if (slugs.length === 0) return crumbs;

  const page = source.getPage(slugs, lang);
  const folders = page ? trail(pageTree(lang), page.url) : [];
  let acc: string[] = [];
  for (const folder of folders) {
    const segment = slugs[acc.length];
    if (!segment) break;
    acc = [...acc, segment];
    if (!source.getPage([...acc, 'overview'], lang)) continue;
    crumbs.push({
      name: labelOf(folder.name, segment),
      url: urlOf(lang, [...acc, 'overview']),
    });
  }
  crumbs.push({ name: title, url: urlOf(lang, slugs) });
  return crumbs;
}
