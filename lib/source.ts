import type { Folder, Item, Node, Root } from 'fumadocs-core/page-tree';
import { loader, type LoaderPlugin } from 'fumadocs-core/source';
import { lucideIconsPlugin } from 'fumadocs-core/source/lucide-icons';
import { remarkMdxMermaid, remarkSteps } from 'fumadocs-core/mdx-plugins';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';
import { applyMdxPreset } from 'fumadocs-mdx/config';
import { defineDocs } from 'fumadocs-mdx/macro';
import { z } from 'zod';
import { openapi } from './openapi';
import { apiReferencePageName } from './openapi-names';
import { defaultLanguage, i18n } from './i18n';
import { apiReferenceFolder } from './shared';

const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    // 38 pages: load them all up front, so the table of contents and body are there without awaiting.
    async: false,
    schema: pageSchema.extend({
      // The title is required: it is the page heading, the browser title and the llms.txt entry.
      title: z.string(),
      // A shorter label for the sidebar, such as "Orders" for "eSIM API - Orders".
      sidebarTitle: z.string().optional(),
    }),
    postprocess: {
      includeProcessedMarkdown: true,
    },
    mdxOptions: applyMdxPreset({
      // ```mermaid code blocks render as diagrams with the <Mermaid /> component. Numbered headings,
      // such as `## 1. Find the package`, render as numbered steps.
      remarkPlugins: (plugins) => [remarkMdxMermaid, remarkSteps, ...plugins],
      // Index code blocks for search too, as the Nextra site did (`search.codeblocks`).
      remarkStructureOptions: {
        types: ['heading', 'paragraph', 'blockquote', 'table', 'mdxJsxFlowElement', 'code'],
      },
    }),
  },
  meta: {
    schema: metaSchema,
  },
});

/** Use `sidebarTitle` from a page's frontmatter as its name in the sidebar. */
function sidebarTitlePlugin(): LoaderPlugin {
  return {
    name: 'sidebar-title',
    transformPageTree: {
      file(node, filePath) {
        if (!filePath) return node;
        const file = this.storage.read(filePath);
        if (file?.format !== 'page') return node;
        const data = file.data as { sidebarTitle?: unknown };
        if (typeof data.sidebarTitle === 'string') node.name = data.sidebarTitle;
        return node;
      },
    },
  };
}

// See https://fumadocs.dev/docs/headless/source-api for more info
export const source = loader(
  {
    docs: docs.toFumadocsSource(),
    // The interactive API reference, generated from public/openapi.json: one page per operation in
    // a folder per tag, such as /api-reference/esim-catalog/get-esim-packages/, and one per webhook
    // event under /api-reference/webhooks/.
    openapi: await openapi.staticSource({
      baseDir: apiReferenceFolder,
      per: 'operation',
      name: apiReferencePageName,
    }),
  },
  {
    baseUrl: '/',
    i18n,
    plugins: [lucideIconsPlugin(), openapi.loaderPlugin(), sidebarTitlePlugin()],
  },
);

export type DocsPage = ReturnType<typeof source.getPages>[number];

/**
 * True for an English page and for a real translation (`page.<lang>.mdx`). False for the English
 * copy that stands in for a page with no translation: the loader lists one in every language, with
 * the English file's path and data.
 *
 * The OpenAPI pages come in with the shared locale `$`, but the loader copies them into each
 * language's storage and gives every page object that language as its `locale`, so `$` never
 * reaches here. They count as English pages, and as stand-ins elsewhere, because the API
 * reference is not translated.
 */
export function isTranslated(page: { locale?: string; path: string }): boolean {
  if (!page.locale || page.locale === defaultLanguage) return true;
  return page.path.endsWith(`.${page.locale}.mdx`) || page.path.endsWith(`.${page.locale}.md`);
}

/** The English pages: what the .md copies, llms.txt, the sitemap, MCP and OG images are built from. */
export function englishPages(): DocsPage[] {
  return source.getPages(defaultLanguage);
}

/** English pages plus every real translation, no stand-in copies. */
export function realPages(): DocsPage[] {
  return source.getPages().filter(isTranslated);
}

/** The languages with a real translation of the page at `slugs`, English first. */
export function translationsOf(slugs: string[]): string[] {
  return i18n.languages.filter((lang) => {
    const page = source.getPage(slugs, lang);
    return page !== undefined && isTranslated(page);
  });
}

function rewriteApiUrl(lang: string, url: string): string {
  const prefix = `/${lang}`;
  if (url === `${prefix}/api-reference` || url.startsWith(`${prefix}/api-reference/`)) return url.slice(prefix.length);
  return url;
}

function rewriteItem(lang: string, item: Item): Item {
  const url = rewriteApiUrl(lang, item.url);
  return url === item.url ? item : { ...item, url };
}

function rewriteNode(lang: string, node: Node): Node {
  switch (node.type) {
    case 'page':
      return rewriteItem(lang, node);
    case 'folder':
      return rewriteFolder(lang, node);
    case 'separator':
      return node;
    default: {
      const unreachable: never = node;
      return unreachable;
    }
  }
}

function rewriteFolder(lang: string, folder: Folder): Folder {
  const index = folder.index ? rewriteItem(lang, folder.index) : folder.index;
  const children = folder.children.map((child) => rewriteNode(lang, child));
  if (index === folder.index && children.every((child, i) => child === folder.children[i])) return folder;
  return { ...folder, ...(index ? { index } : {}), children };
}

/**
 * Sidebar tree for `lang`. The API reference is English only, so non-English trees point at
 * `/api-reference/...` instead of `/<lang>/api-reference/...`. The tree returned by the loader is copied, not edited.
 */
export function pageTree(lang: string): Root {
  const tree = source.getPageTree(lang);
  if (lang === defaultLanguage) return tree;
  return { ...tree, children: tree.children.map((child) => rewriteNode(lang, child)) };
}
