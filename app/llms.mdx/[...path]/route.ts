import { markdownParams, markdownResponse } from '@/lib/markdown-route';

// The Markdown copy of every page, as a file: /esims/orders.md, and /index.md for the home page.
// next.config.mjs rewrites `/<path>.md` here.
export const revalidate = false;

export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  return markdownResponse(path.join('/'), { negotiated: false });
}

export const generateStaticParams = markdownParams;
