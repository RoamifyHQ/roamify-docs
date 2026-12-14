'use client';
import { preload } from 'react-dom';
import { createOpenAPIPage } from 'fumadocs-openapi/ui';

/**
 * The API reference page. Each operation has a "Send" playground: paste an access token from the
 * Partner Portal (API Keys) under Authorization, pick Development or Production, and send a real
 * request. The token stays in this browser tab (sessionStorage) and goes only to the Roamify API,
 * through this site's /api/proxy/ route, because the API sends no CORS headers.
 */
export const OpenAPIPage = createOpenAPIPage({
  async loadDocument(id) {
    if (typeof window === 'undefined') {
      // the browser starts downloading the specification with the page
      preload(`/api/openapi/${id}/`, { as: 'fetch', crossOrigin: 'anonymous' });
      const { openapi } = await import('@/lib/openapi');
      return (await openapi.getSchema(id)).bundled;
    }
    return (await fetch(`/api/openapi/${id}/`)).json();
  },
});
