import 'server-only';
import { notFound } from 'next/navigation';
import { discoveryLinkHeader } from '../site.config.mjs';
import { getAiPages, textHeaders } from './ai';

const describedBy = discoveryLinkHeader({ openapi: true });

/**
 * The Markdown copy of a page, by its path like `esims/orders.md`.
 *
 * As a file (`/esims/orders.md`) it is a noindex alternate of the HTML page. When proxy.ts serves it at
 * the page URL itself for `Accept: text/markdown`, noindex is left out: it could deindex the real page.
 */
export async function markdownResponse(mdPath: string, { negotiated }: { negotiated: boolean }) {
  const page = (await getAiPages()).find((p) => p.mdPath === mdPath);
  if (!page) notFound();

  return new Response(page.markdown, {
    headers: {
      ...textHeaders('text/markdown; charset=utf-8'),
      'X-Markdown-Tokens': String(page.tokens),
      'Content-Location': page.url,
      Link: `<${page.url}>; rel="canonical", ${describedBy}`,
      ...(negotiated ? { Vary: 'Accept' } : { 'X-Robots-Tag': 'noindex, follow' }),
    },
  });
}

export async function markdownParams() {
  return (await getAiPages()).map((p) => ({ path: p.mdPath.split('/') }));
}
