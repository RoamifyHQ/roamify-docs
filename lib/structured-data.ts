import { site } from '../site.config.mjs';
import type { AiPage } from './ai';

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

/** JSON-LD for a page, from the same data as llms.txt, ai.txt and the Markdown copies. */
export function structuredData(page: AiPage): string {
  const graph: Record<string, unknown>[] = [];
  if (page.route === '') graph.push(organization, webSite);
  graph.push({
    '@type': 'TechArticle',
    headline: page.title,
    description: page.description,
    url: page.url,
    inLanguage: site.language,
    ...(page.lastmod ? { dateModified: page.lastmod } : {}),
    isPartOf: { '@id': webSite['@id'] },
    publisher: { '@id': organization['@id'] },
    ...(page.route === '' ? {} : { mainEntityOfPage: page.url }),
  });
  if (page.breadcrumbs.length > 1) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: page.breadcrumbs.map((b, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: b.name,
        item: b.url,
      })),
    });
  }
  if (page.faq?.length) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: page.faq.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}
