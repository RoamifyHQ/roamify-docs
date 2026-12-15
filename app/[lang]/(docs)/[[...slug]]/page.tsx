import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  PageLastUpdate,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/docs/page';
import { Callout } from 'fumadocs-ui/components/callout';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { OpenAPIPage } from '@/components/api-page';
import { getMDXComponents } from '@/components/mdx';
import { getAiPage } from '@/lib/ai';
import { defaultLanguage, htmlLangOf, localePath } from '@/lib/i18n';
import { uiOf } from '@/lib/i18n/ui';
import { appName, gitConfig, getPageImageUrl, siteUrl } from '@/lib/shared';
import { isTranslated, source, translationsOf } from '@/lib/source';
import { structuredData } from '@/lib/structured-data';

/** The heading id GitHub (and Nextra before) gives a heading: lowercase, punctuation dropped, spaces to dashes. */
function headingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replace(/ /g, '-');
}

type Props = { params: Promise<{ lang: string; slug?: string[] }> };

/** The absolute URL of a page in `lang`, with the trailing slash the site uses. */
function pageUrl(lang: string, slugs: string[]): string {
  const route = slugs.join('/');
  return `${siteUrl}${localePath(lang, route === '' ? '/' : `/${route}/`)}`;
}

export default async function Page(props: Props) {
  const { lang, slug } = await props.params;
  const page = source.getPage(slug, lang);
  if (!page) notFound();
  const english = lang === defaultLanguage;
  // The Markdown copy, JSON-LD and dates are of the English page (lib/ai.ts).
  const ai = await getAiPage(page.slugs);
  const markdownUrl = `/${ai?.mdPath ?? 'index.md'}`;
  const jsonLd = ai && english && (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData(ai) }} />
  );

  if (page.type === 'openapi') {
    // Generated from public/openapi.json. No right rail: the reference needs the full width for its
    // request and response column, so the page actions sit under the title.
    return (
      <DocsPage full>
        {jsonLd}
        <DocsTitle>{page.data.title}</DocsTitle>
        {ai?.description ? <DocsDescription className="mb-0">{ai.description}</DocsDescription> : null}
        <div className="flex flex-row flex-wrap items-center gap-2 border-b pb-6">
          <MarkdownCopyButton markdownUrl={markdownUrl} />
          <ViewOptionsPopover
            markdownUrl={markdownUrl}
            githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/public/openapi.json`}
          />
        </div>
        <DocsBody>
          <OpenAPIPage {...page.data.getOpenAPIPageProps()} />
        </DocsBody>
      </DocsPage>
    );
  }

  const MDX = page.data.body;
  // A page with no translation yet is the English page, with a notice.
  const notice = !isTranslated(page) ? (
    <Callout type="info" className="mt-0">
      {uiOf(lang)['site.untranslated']}
    </Callout>
  ) : null;
  const githubUrl = `https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/content/docs/${page.path}`;

  return (
    <DocsPage
      toc={page.data.toc}
      full={page.data.full}
      tableOfContent={{
        header: (
          <div className="mb-6 flex flex-row flex-wrap items-center gap-2">
            <MarkdownCopyButton markdownUrl={markdownUrl} />
            <ViewOptionsPopover markdownUrl={markdownUrl} githubUrl={githubUrl} />
          </div>
        ),
      }}
    >
      {jsonLd}
      {/* The id keeps links to the old `# Title` heading working, like #authentication. */}
      <DocsTitle id={headingId(page.data.title)}>{page.data.title}</DocsTitle>
      {page.data.description ? <DocsDescription className="mb-0">{page.data.description}</DocsDescription> : null}
      <DocsBody>
        {notice}
        <MDX components={getMDXComponents({ a: createRelativeLink(source, page) }, lang)} />
      </DocsBody>
      {ai?.lastmod && english ? <PageLastUpdate date={new Date(ai.lastmod)} /> : null}
    </DocsPage>
  );
}

// Built ahead: every English page and every real translation. A page with no translation in a language
// is rendered on its first visit, then cached.
export async function generateStaticParams({ params }: { params: { lang: string } }) {
  return source
    .getPages(params.lang)
    .filter(isTranslated)
    .map((page) => ({ slug: page.slugs }));
}

export const dynamicParams = true;

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { lang, slug } = await props.params;
  const page = source.getPage(slug, lang);
  if (!page) notFound();
  const ai = await getAiPage(page.slugs);
  // API reference descriptions can run to paragraphs: use the short one from lib/ai.ts there.
  const description = page.type === 'openapi' ? ai?.description : (page.data.description ?? ai?.description);
  // A translation is its own page; an English stand-in points search engines at the English page.
  const translated = lang === defaultLanguage || isTranslated(page);
  const url = translated ? pageUrl(lang, page.slugs) : ai?.url;
  const translations = translated ? translationsOf(page.slugs) : [];
  const languages =
    translations.length > 1
      ? {
          ...Object.fromEntries(translations.map((code) => [htmlLangOf(code), pageUrl(code, page.slugs)])),
          'x-default': pageUrl(defaultLanguage, page.slugs),
        }
      : undefined;

  return {
    title: page.data.title,
    description,
    alternates: {
      canonical: url,
      ...(languages ? { languages } : {}),
      types: {
        ...(ai ? { 'text/markdown': ai.mdUrl } : {}),
        // Feed readers find the changelog feed from any page.
        'application/rss+xml': [{ url: '/changelog/rss.xml', title: 'Roamify API changelog' }],
      },
    },
    openGraph: {
      type: 'website',
      url,
      siteName: appName,
      title: page.data.title,
      description,
      images: getPageImageUrl(page).url,
    },
    // Read by some AI agents and GEO checkers; invisible to readers.
    other: description ? { 'ai-summary': description } : undefined,
  };
}
