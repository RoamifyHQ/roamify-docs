import { markdownParams, markdownResponse } from '@/lib/markdown-route';

// The same Markdown, served by proxy.ts at the page URL itself for `Accept: text/markdown`.
export const revalidate = false;

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return markdownResponse(path.join('/'), { negotiated: true });
}

export const generateStaticParams = markdownParams;
