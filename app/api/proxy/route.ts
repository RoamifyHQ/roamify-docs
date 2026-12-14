import { openapi } from '@/lib/openapi';
import { apiEnvironments } from '@/lib/shared';

/**
 * Forwards "Send" requests from the API reference playground to the Roamify API, which sends no CORS
 * headers. Only the two Roamify API hosts and their /api/ paths are allowed. The reader's own token
 * travels in the Authorization header and is never stored or logged here.
 */
const allowedOrigins = Object.values(apiEnvironments).map((env) => env.apiUrl);

export const { GET, HEAD, POST, PUT, PATCH, DELETE } = openapi.createProxy({
  allowedOrigins,
  filterRequest: (request) => new URL(request.url).pathname.startsWith('/api/'),
  overrides: {
    request: (request) => {
      // Never forward this site's cookies to the API.
      const headers = new Headers(request.headers);
      headers.delete('cookie');
      // `duplex` is required by Node when a request keeps a streamed body.
      return new Request(request, { headers, duplex: 'half' } as RequestInit);
    },
  },
});
