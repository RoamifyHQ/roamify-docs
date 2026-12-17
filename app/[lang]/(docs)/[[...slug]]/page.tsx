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
import { getAiPage, type AiPage } from '@/lib/ai';
import { breadcrumbsFor } from '@/lib/breadcrumbs';
import { defaultLanguage, htmlLangOf, localePath } from '@/lib/i18n';
import { uiOf } from '@/lib/i18n/ui';
import { extractFaq, mdxToMarkdown } from '@/lib/markdown';
import { documentTitle, tightenMetaDescription } from '@/lib/meta-description';
import { appName, gitConfig, getPageImageUrl, routeOf, siteUrl } from '@/lib/shared';
import { isTranslated, source, translationsOf, type DocsPage as SourcePage } from '@/lib/source';
import { structuredData, type StructuredView } from '@/lib/structured-data';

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

async function jsonLdView(lang: string, page: SourcePage, ai: AiPage, description?: string): Promise<StructuredView> {
  const translated = lang === defaultLanguage || isTranslated(page);
  const route = routeOf(page.slugs);
  let faq: StructuredView['faq'];
  if ((route === 'faq' || route === 'affiliate/faq') && page.type !== 'openapi') {
    const items = extractFaq(mdxToMarkdown(await page.data.getText('raw')));
    if (items.length) faq = items;
  }
  return {
    inLanguage: htmlLangOf(translated ? lang : defaultLanguage),
    url: translated ? pageUrl(lang, page.slugs) : ai.url,
    title: page.data.title,
    description: description ?? ai.description,
    breadcrumbs: translated ? breadcrumbsFor(lang, page.slugs, page.data.title) : ai.breadcrumbs,
    ...(faq ? { faq } : {}),
  };
}

function metaDescription(page: SourcePage, ai: AiPage | undefined): string | undefined {
  const raw = page.type === 'openapi' ? ai?.description : (page.data.description ?? ai?.description);
  return raw ? tightenMetaDescription(raw) : undefined;
}

export default async function Page(props: Props) {
  const { lang, slug } = await props.params;
  const page = source.getPage(slug, lang);
  if (!page) notFound();
  const english = lang === defaultLanguage;
  // The Markdown copy and dates come from the English page (lib/ai.ts). JSON-LD uses this page's language.
  const ai = await getAiPage(page.slugs);
  const description = metaDescription(page, ai);
  const markdownUrl = `/${ai?.mdPath ?? 'index.md'}`;
  const jsonLd = ai ? (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData(ai, await jsonLdView(lang, page, ai, description)) }} />
  ) : null;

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

// Built ahead: every real translation, plus English stand-ins for guides that are not translated yet.
// Localized API reference URLs are not built. proxy.ts redirects them to the English reference.
// Unknown paths 404 here instead of rendering on demand, which used to read docs files the
// serverless bundle does not include.
export async function generateStaticParams({ params }: { params: { lang: string } }) {
  return source
    .getPages(params.lang)
    .filter((page) => isTranslated(page) || page.type !== 'openapi')
    .map((page) => ({ slug: page.slugs }));
}

export const dynamicParams = false;

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { lang, slug } = await props.params;
  const page = source.getPage(slug, lang);
  if (!page) notFound();
  const ai = await getAiPage(page.slugs);
  const description = metaDescription(page, ai);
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

  const title = documentTitle(page.data.title);
  return {
    title,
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
      title: typeof title === 'string' ? page.data.title : title.absolute,
      description,
      images: getPageImageUrl(page).url,
    },
    // Read by some AI agents and GEO checkers; invisible to readers.
    other: description ? { 'ai-summary': description } : undefined,
  };
}
