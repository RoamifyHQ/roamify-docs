import type { ReactNode } from 'react';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { Footer } from '@/components/footer';
import { baseOptions } from '@/lib/layout.shared';
import { source } from '@/lib/source';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <>
      {/* Guides and API reference are sidebar roots, switched from the sidebar dropdown. */}
      <DocsLayout tree={source.getPageTree()} {...baseOptions()} tabMode="auto">
        {children}
      </DocsLayout>
      <Footer />
    </>
  );
}
