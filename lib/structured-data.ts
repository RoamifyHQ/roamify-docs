import { site } from '../site.config.mjs';
import type { AiPage } from './ai';

export type StructuredView = {
  inLanguage?: string;
  url?: string;
  title?: string;
  description?: string;
  breadcrumbs?: { name: string; url: string }[];
  faq?: { question: string; answer: string }[];
};

const organization = {
  '@type': 'Organization',
  '@id': `${site.organization.url}/#organization`,
  name: site.organization.name,
  legalName: site.organization.legalName,
  url: site.organization.url,
  logo: site.logo,
  sameAs: site.sameAs,
  contactPoint: { '@type': 'ContactPoint', contactType: 'customer support', email: site.contactEmail },
};

const webSite = {
  '@type': 'WebSite',
  '@id': `${site.url}/#website`,
  name: site.name,
  url: site.url,
  description: site.description,
  inLanguage: site.language,
  publisher: { '@id': organization['@id'] },
};

/** JSON-LD for a page. `view` carries the localized title, description, URL and language when set. */
export function structuredData(page: AiPage, view: StructuredView = {}): string {
  const inLanguage = view.inLanguage ?? site.language;
  const url = view.url ?? page.url;
  const title = view.title ?? page.title;
  const description = view.description ?? page.description;
  const breadcrumbs = view.breadcrumbs ?? page.breadcrumbs;
  const faq = view.faq ?? page.faq;
  const graph: Record<string, unknown>[] = [];
  if (page.route === '') graph.push(organization, webSite);
  graph.push({
    '@type': 'TechArticle',
    headline: title,
    description,
    url,
    inLanguage,
    ...(page.lastmod ? { dateModified: page.lastmod } : {}),
    isPartOf: { '@id': webSite['@id'] },
    publisher: { '@id': organization['@id'] },
    ...(page.route === '' ? {} : { mainEntityOfPage: url }),
  });
  if (breadcrumbs.length > 1) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbs.map((b, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: b.name,
        item: b.url,
      })),
    });
  }
  if (faq?.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: faq.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
