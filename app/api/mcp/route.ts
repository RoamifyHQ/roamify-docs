import { createMcpHandler, McpServer } from '@modelcontextprotocol/server';
import { registerSearchTool, registerSourceTools } from 'fumadocs-core/mcp';
import { searchServer } from '@/lib/search';
import { docsLlms } from '@/lib/llms';
import { source } from '@/lib/source';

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

  registerSourceTools(mcp, source, docsLlms);
  registerSearchTool(mcp, searchServer);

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
