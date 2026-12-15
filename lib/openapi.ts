import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createOpenAPI } from 'fumadocs-openapi/server';
import { apiEnvironments, apiTokenPlaceholder } from './shared';

/**
 * The API reference is generated from `public/openapi.json`, the same file the site serves at
 * /openapi.json. Edit that file to change the reference.
 *
 * In memory only, the servers are listed Development first, so copied samples and "Send" in the
 * playground use the development API unless the reader picks Production.
 */
async function loadRoamifyApi() {
  const file = path.join(process.cwd(), 'public', 'openapi.json');
  const document = JSON.parse(await readFile(file, 'utf8')) as Record<string, unknown>;

  const components = document.components as
    | { securitySchemes?: Record<string, Record<string, unknown>> }
    | undefined;
  const bearer = components?.securitySchemes?.bearerAuth;
  if (bearer && typeof bearer.description === 'string') {
    bearer.description += ` Examples on this site use \`${apiTokenPlaceholder}\`.`;
  }

  return {
    ...document,
    servers: [
      { url: apiEnvironments.development.apiUrl, description: apiEnvironments.development.name },
      { url: apiEnvironments.production.apiUrl, description: apiEnvironments.production.name },
    ],
  };
}

export const openapi = createOpenAPI({
  // The id ends up in URLs (`/api/openapi/roamify-api/`), so it stays URL-safe.
  input: { 'roamify-api': loadRoamifyApi },
  // The browser calls the API through /api/proxy/, because the API sends no CORS headers.
  proxyUrl: '/api/proxy/',
  // Pages load the specification once per browser session from /api/openapi/roamify-api/
  // instead of carrying it in every page's props.
  includeDocument: false,
});
