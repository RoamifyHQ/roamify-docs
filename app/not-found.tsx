import Link from 'next/link';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { DocsBody, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/docs/page';
import { baseOptions } from '@/lib/layout.shared';
import { source } from '@/lib/source';

export default function NotFound() {
  return (
    <DocsLayout tree={source.getPageTree()} {...baseOptions()}>
      <DocsPage>
        <DocsTitle>Page not found</DocsTitle>
        <DocsBody>
          <p>This page does not exist, or it has moved.</p>
          <p>
            <Link href="/">Go back to the docs home</Link>
          </p>
        </DocsBody>
      </DocsPage>
    </DocsLayout>
  );
}
