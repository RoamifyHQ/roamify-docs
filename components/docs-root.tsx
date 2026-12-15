'use client';

import { RootProvider } from 'fumadocs-ui/provider/next';
import type { ReactNode } from 'react';
import SearchDialog from '@/components/search';

/** Dark by default, as the Nextra site was. Search uses the prerendered Orama index. */
export function DocsRoot({ children }: { children: ReactNode }) {
  return (
    <RootProvider
      theme={{ defaultTheme: 'dark' }}
      search={{ SearchDialog }}
    >
      {children}
    </RootProvider>
  );
}
