import { fileURLToPath } from 'node:url';
import { createMDX } from 'fumadocs-mdx/next';
import { discoveryLinkHeader } from './site.config.mjs';

const withMDX = createMDX();

// public/openapi.json is hand-maintained; it is advertised in the Link header while it exists.
const describedBy = discoveryLinkHeader({ openapi: true });
const cache = { key: 'Cache-Control', value: 'public, s-maxage=3600, stale-while-revalidate=86400' };
const cors = { key: 'Access-Control-Allow-Origin', value: '*' };

// IndexNow key file. Present only when INDEXNOW_KEY is set at build time. The key is not committed.
const indexNowKey = process.env.INDEXNOW_KEY ?? '';
const indexNowRewrites = /^[A-Za-z0-9-]{8,128}$/.test(indexNowKey)
  ? [{ source: `/${indexNowKey}.txt`, destination: '/api/indexnow-key' }]
  : [];

/** @type {import('next').NextConfig} */
const config = {
  reactStrictMode: true,
  // Every page keeps the URL it had before Fumadocs: docs.getroamify.com/esims/orders/
  trailingSlash: true,
  // This folder is the workspace root, even when a lockfile sits in a parent folder.
  turbopack: { root: fileURLToPath(new URL('.', import.meta.url)) },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-XSS-Protection', value: '1; mode=block' },
          { key: 'Referrer-Policy', value: 'same-origin' },
          // Point agents at the site-level AI files from every page.
          { key: 'Link', value: describedBy },
        ],
      },
      {
        source: '/openapi.json',
        headers: [{ key: 'Content-Type', value: 'application/json; charset=utf-8' }, cache, cors],
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: indexNowRewrites,
      // `/esims/orders.md` is the Markdown copy of `/esims/orders/`. After files and app routes, so
      // /.well-known/agent-skills/<name>/SKILL.md keeps its own route. The Markdown routes themselves
      // are left alone, or a rewrite to them would be rewritten a second time.
      afterFiles: [
        {
          source: '/:path((?!llms\\.mdx/|md-accept/|\\.well-known/).+)\\.md',
          destination: '/llms.mdx/:path.md',
        },
      ],
    };
  },
  images: {
    dangerouslyAllowSVG: true,
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.sanity.io' },
      { protocol: 'https', hostname: 'firebasestorage.googleapis.com' },
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'imagedelivery.net' },
      { protocol: 'https', hostname: 'cdn.statically.io' },
      { protocol: 'https', hostname: 'cdn.jsdelivr.net' },
      { protocol: 'https', hostname: 'storage.googleapis.com' },
      { protocol: 'https', hostname: 'www.facebook.com' },
      { protocol: 'https', hostname: 'www.getroamify.com' },
    ],
  },
  devIndicators: {
    position: 'bottom-right',
  },
};

export default withMDX(config);
