'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { DocsBody, DocsPage, DocsTitle } from 'fumadocs-ui/layouts/docs/page';
import { useSiteString } from '@/components/site-strings';
import { localePath } from '@/lib/i18n';

/** Inside the docs layout of the language, so the sidebar and search stay in that language. */
export default function NotFound() {
  const { lang } = useParams<{ lang?: string }>();
  return (
    <DocsPage>
      <DocsTitle>{useSiteString('site.notFoundTitle')}</DocsTitle>
      <DocsBody>
        <p>{useSiteString('site.notFoundBody')}</p>
        <p>
          <Link href={localePath(lang ?? 'en', '/')}>{useSiteString('site.notFoundLink')}</Link>
        </p>
      </DocsBody>
    </DocsPage>
  );
}
