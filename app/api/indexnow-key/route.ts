const key = process.env.INDEXNOW_KEY ?? '';
const valid = /^[A-Za-z0-9-]{8,128}$/.test(key);

export const dynamic = 'force-static';

/**
 * IndexNow key file. Set INDEXNOW_KEY at build time (8 to 128 letters, digits or hyphens).
 * next.config.mjs rewrites /<key>.txt to this route. Unset or invalid keys answer 404.
 * The key is public by design once published, and it is not printed in logs.
 */
export function GET() {
  if (!valid) return new Response('Not found', { status: 404 });
  return new Response(`${key}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
