import type { ReactNode } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { Footer } from '@/components/footer';
import { baseOptions } from '@/lib/layout.shared';
import { source } from '@/lib/source';

export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  return (
    <>
      {/* Guides and API reference are sidebar roots, switched from the sidebar dropdown. */}
      <DocsLayout tree={source.getPageTree(lang)} {...baseOptions(lang)} tabMode="auto">
        {children}
      </DocsLayout>
      <Footer lang={lang} />
    </>
  );
}
