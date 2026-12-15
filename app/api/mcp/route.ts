import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { registerSearchTool, registerSourceTools } from 'fumadocs-core/mcp';
import { searchServer } from '@/lib/search';
import { docsLlms } from '@/lib/llms';
import { defaultLanguage } from '@/lib/i18n';
import { source } from '@/lib/source';

// The docs MCP server is English only, like llms.txt: the page list is the English tree, and a page
// is looked up among English pages, so a /<lang>/ URL is not served as its English copy.
const englishLlms: typeof docsLlms = { ...docsLlms, index: () => docsLlms.index(defaultLanguage) };
const englishSource = {
  ...source,
  getPageByUrl: (url: string) => source.getPageByUrl(url, defaultLanguage),
} as typeof source;
// Search answers from the English index whatever locale a client asks for, so translated pages
// never reach MCP clients.
const englishSearch = {
  ...searchServer,
  search: (query: string, options?: Parameters<typeof searchServer.search>[1]) =>
    searchServer.search(query, { ...options, locale: defaultLanguage }),
} as typeof searchServer;

// A docs MCP server at /api/mcp/: `search`, `list_pages` and `get_page`, read-only, over the same
// search index and Markdown as the site. Nothing here can call the Roamify API.
const handler = createMcpHandler(() => {
  const mcp = new McpServer(
    {
      name: 'roamify-docs',
      version: '1.0.0',
    },
    // the tools never change, a stream to watch them would hold a serverless function open
    { capabilities: { tools: { listChanged: false } } },
  );

  registerSourceTools(mcp, englishSource, englishLlms);
  registerSearchTool(mcp, englishSearch);

  return mcp;
});

export async function GET(request: Request) {
  return handler.fetch(request);
}

export async function POST(request: Request) {
  return handler.fetch(request);
}

export async function DELETE(request: Request) {
  return handler.fetch(request);
}
