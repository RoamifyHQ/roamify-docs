'use client';

import { useEffect } from 'react';
import { useRouter } from 'fumadocs-core/framework';
import { staticClient } from 'fumadocs-core/search/client/orama-static';

// WebMCP (https://webmachinelearning.github.io/webmcp/): lets a browser-based AI agent call tools that the
// page registers. The tools only read the docs or move between pages. The API is experimental, so a
// missing API does nothing.

interface ModelContextTool<Input> {
  name: string;
  description: string;
  inputSchema?: object;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Input) => Promise<unknown>;
}

interface ModelContext {
  registerTool: <Input>(tool: ModelContextTool<Input>, options?: { signal?: AbortSignal }) => unknown;
}

type ToolResult = { content: { type: 'text'; text: string }[] };

const text = (value: string): ToolResult => ({ content: [{ type: 'text', text: value }] });

async function getText(path: string): Promise<string> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} returned ${response.status}`);
  return response.text();
}

/** A same-origin page path like `esims/refunds`, from a path or URL. */
function pagePath(input: string): string {
  const parsed = new URL(input.startsWith('/') || /^[a-z]+:/i.test(input) ? input : `/${input}`, window.location.origin);
  if (parsed.origin !== window.location.origin) throw new Error('Only pages of this site are allowed');
  const path = parsed.pathname.replace(/^\/+|\/+$/g, '').replace(/\.md$/, '');
  if (!/^[a-z0-9/_-]*$/i.test(path) || path.includes('..')) throw new Error('Invalid page path');
  return path;
}

export function WebMCP() {
  const router = useRouter();

  useEffect(() => {
    const context = ((document as unknown as { modelContext?: ModelContext }).modelContext ??
      (navigator as unknown as { modelContext?: ModelContext }).modelContext);
    if (!context?.registerTool) return;

    const controller = new AbortController();
    const options = { signal: controller.signal };
    const client = staticClient({ locale: 'en', from: '/api/search/' });

    const tools: ModelContextTool<never>[] = [
      {
        name: 'list_doc_pages',
        description:
          'List every page of the Roamify API documentation with a one-line description and its markdown URL.',
        inputSchema: { type: 'object', properties: {} },
        annotations: { readOnlyHint: true },
        execute: async () => text(await getText('/llms.txt')),
      },
      {
        name: 'search_docs',
        description: 'Search the Roamify API documentation. Returns matching pages and headings with their URLs.',
        inputSchema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] },
        annotations: { readOnlyHint: true },
        execute: async ({ query }: { query: string }) => text(JSON.stringify(await client.search(query))),
      },
      {
        name: 'read_doc_page',
        description:
          'Read one page of the Roamify API documentation as markdown. Use list_doc_pages to find paths, for example "authentication" or "esims/orders". An empty path is the home page.',
        inputSchema: {
          type: 'object',
          properties: {
            path: {
              type: 'string',
              description: 'Page path without a leading slash or extension, for example "esims/refunds".',
            },
          },
          required: ['path'],
        },
        annotations: { readOnlyHint: true },
        execute: async ({ path }: { path?: string }) => {
          const page = pagePath(path ?? '');
          return text(await getText(`/${page === '' ? 'index' : page}.md`));
        },
      },
      {
        name: 'open_page',
        description: 'Open a page of the Roamify API documentation in this tab, by its path or URL.',
        inputSchema: {
          type: 'object',
          properties: { url: { type: 'string', description: 'Path or URL, for example /esims/orders/' } },
          required: ['url'],
        },
        execute: async ({ url }: { url: string }) => {
          const page = pagePath(url);
          const target = page === '' ? '/' : `/${page}/`;
          router.push(target);
          return text(`opened ${target}`);
        },
      },
    ];

    for (const tool of tools) {
      try {
        Promise.resolve(context.registerTool(tool, options)).catch(() => {});
      } catch {
        // Experimental API: ignore registration problems.
      }
    }

    return () => controller.abort();
  }, [router]);

  return null;
}
