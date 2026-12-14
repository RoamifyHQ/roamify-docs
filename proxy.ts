import { type NextRequest, NextResponse } from 'next/server';
import { isMarkdownPreferred } from 'fumadocs-core/negotiation';

// Content negotiation for AI agents: GET /esims/orders/ with `Accept: text/markdown` returns the
// Markdown copy of the page. Browsers and curl (`*/*` alone) keep getting HTML. Files like
// /esims/orders.md are served by the rewrite in next.config.mjs.
export default function proxy(request: NextRequest) {
  const markdown = isMarkdownPreferred(request, {
    markdownMediaTypes: ['text/markdown', 'text/x-markdown'],
  });

  // HTML: Next 16 replaces the Vary header of app pages with its own list, so `Vary: Accept` set
  // here would be dropped. The Markdown response does carry it (lib/markdown-route.ts).
  if (!markdown) return NextResponse.next();

  const route = request.nextUrl.pathname.replace(/^\/+|\/+$/g, '');
  return NextResponse.rewrite(new URL(`/md-accept/${route === '' ? 'index' : route}.md`, request.nextUrl));
}

export const config = {
  // Page paths only: no Next internals, API, images, Markdown routes or paths with a file extension.
  matcher: ['/((?!_next/|api/|og/|llms\\.mdx/|md-accept/|\\.well-known/|.*\\.[a-zA-Z0-9]+$).*)'],
};
