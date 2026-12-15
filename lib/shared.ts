import { createGetUrl } from 'fumadocs-core/source';
import { site } from '../site.config.mjs';

export const appName = 'eSIM API - Roamify';
export const appDescription =
  'Best eSIM API for travel businesses. Roamify API is a robust platform that enables you to create a travel business at scale.';

/** Docs live at the site root, so every page keeps the URL it had before Fumadocs. */
export const docsRoute = '/';
export const docsImageRoute = '/og/docs';

/** The public origin, without a trailing slash. */
export const siteUrl = site.url.replace(/\/+$/, '');

export const gitConfig = {
  user: 'RoamifyHQ',
  repo: 'roamify-docs',
  branch: 'main',
};

/** Route of a page, as in content/docs: '' for the home page, else like 'esims/orders'. */
export function routeOf(slugs: string[]): string {
  return slugs.join('/');
}

/** The canonical HTML URL. The site uses trailing slashes (`trailingSlash: true`). */
export function canonicalUrl(slugs: string[]): string {
  const route = routeOf(slugs);
  return route === '' ? `${siteUrl}/` : `${siteUrl}/${route}/`;
}

/** The path of the Markdown copy of a page: `index.md` for the home page. */
export function markdownPath(slugs: string[]): string {
  const route = routeOf(slugs);
  return route === '' ? 'index.md' : `${route}.md`;
}

export function markdownUrl(slugs: string[]): string {
  return `${siteUrl}/${markdownPath(slugs)}`;
}

const getImageUrl = createGetUrl(docsImageRoute);

/** The OG image of a page. Images are English only, so a translation uses the English page's image. */
export function getPageImageUrl(page: { slugs: string[] }) {
  const segments = [...page.slugs, 'image.png'];

  return { segments, url: getImageUrl(segments) };
}

/** The folder of the generated API reference, under content/docs. */
export const apiReferenceFolder = 'api-reference';

/**
 * Hosts the API reference and its "Send" playground can call. Development comes first, so samples
 * and live tests default to the development API rather than real orders and money.
 */
export const apiEnvironments = {
  development: { name: 'Development', apiUrl: 'https://api-dev.getroamify.com' },
  production: { name: 'Production (Live)', apiUrl: 'https://api.getroamify.com' },
} as const;

/** Placeholder for the access token in code samples. Never a real token. */
export const apiTokenPlaceholder = '$ROAMIFY_API_KEY';
