import type { ReactNode } from 'react';
import { DocsLayout } from '@/components/ai/layout';
import { Footer } from '@/components/footer';
import { baseOptions } from '@/lib/layout.shared';
import { source } from '@/lib/source';

// Ask AI shows only when the site is built with a Vercel AI Gateway key (see README).
const askAi = Boolean(process.env.AI_GATEWAY_API_KEY);

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      <DocsLayout tree={source.getPageTree()} {...baseOptions()} askAi={askAi}>
        {children}
      </DocsLayout>
      <Footer />
    </>
  );
}
