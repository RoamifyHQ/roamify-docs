import { loader, type LoaderPlugin } from 'fumadocs-core/source';
import { lucideIconsPlugin } from 'fumadocs-core/source/lucide-icons';
import { remarkMdxMermaid } from 'fumadocs-core/mdx-plugins';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';
import { applyMdxPreset } from 'fumadocs-mdx/config';
import { defineDocs } from 'fumadocs-mdx/macro';
import { z } from 'zod';
import { openapi } from './openapi';
import { apiReferencePageName } from './openapi-names';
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
    // Git last-modified dates, for the sitemap, JSON-LD and "Last updated". lib/ai.ts ignores them in a
    // shallow clone, where every file would get the checkout date.
    lastModified: true,
    postprocess: {
      includeProcessedMarkdown: true,
    },
    mdxOptions: applyMdxPreset({
      // ```mermaid code blocks render as diagrams with the <Mermaid /> component.
      remarkPlugins: (plugins) => [remarkMdxMermaid, ...plugins],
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
    plugins: [lucideIconsPlugin(), openapi.loaderPlugin(), sidebarTitlePlugin()],
  },
);

export type DocsPage = ReturnType<typeof source.getPages>[number];
