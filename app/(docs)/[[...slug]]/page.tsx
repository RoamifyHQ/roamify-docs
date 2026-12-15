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
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { OpenAPIPage } from '@/components/api-page';
import { PageFeedback } from '@/components/feedback';
import { getMDXComponents } from '@/components/mdx';
import { getAiPage } from '@/lib/ai';
import { appName, gitConfig, getPageImageUrl } from '@/lib/shared';
import { source } from '@/lib/source';
import { structuredData } from '@/lib/structured-data';

/** The heading id GitHub (and Nextra before) gives a heading: lowercase, punctuation dropped, spaces to dashes. */
function headingId(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replace(/ /g, '-');
}

type Props = { params: Promise<{ slug?: string[] }> };

// "Was this page helpful?" shows when the site is built with a PostHog key (see README).
const feedback = Boolean(process.env.POSTHOG_PROJECT_API_KEY);

export default async function Page(props: Props) {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();
  const ai = await getAiPage(page.slugs);
  const markdownUrl = `/${ai?.mdPath ?? 'index.md'}`;
  const jsonLd = ai && (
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
        {feedback ? <PageFeedback url={page.url} /> : null}
      </DocsPage>
    );
  }

  const MDX = page.data.body;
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
        <MDX components={getMDXComponents({ a: createRelativeLink(source, page) })} />
      </DocsBody>
      {ai?.lastmod ? <PageLastUpdate date={new Date(ai.lastmod)} /> : null}
      {feedback ? <PageFeedback url={page.url} /> : null}
    </DocsPage>
  );
}

export function generateStaticParams() {
  return source.generateParams();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug);
  if (!page) notFound();
  const ai = await getAiPage(page.slugs);
  // API reference descriptions can run to paragraphs: use the short one from lib/ai.ts there.
  const description = page.type === 'openapi' ? ai?.description : (page.data.description ?? ai?.description);

  return {
    title: page.data.title,
    description,
    alternates: {
      canonical: ai?.url,
      types: {
        ...(ai ? { 'text/markdown': ai.mdUrl } : {}),
        // Feed readers find the changelog feed from any page.
        'application/rss+xml': [{ url: '/changelog/rss.xml', title: 'Roamify API changelog' }],
      },
    },
    openGraph: {
      type: 'website',
      url: ai?.url,
      siteName: appName,
      title: page.data.title,
      description,
      images: getPageImageUrl(page).url,
    },
    // Read by some AI agents and GEO checkers; invisible to readers.
    other: description ? { 'ai-summary': description } : undefined,
  };
}
