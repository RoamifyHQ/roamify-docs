import { siteUrl } from '@/lib/shared';

// Page feedback ("Was this page helpful?") goes to PostHog as a `docs_feedback` event.
// Set POSTHOG_PROJECT_API_KEY (the project's public key, phc_...) and, outside PostHog US Cloud,
// POSTHOG_HOST (such as https://eu.i.posthog.com). Without the key the widget is hidden.
const key = process.env.POSTHOG_PROJECT_API_KEY;
const host = (process.env.POSTHOG_HOST ?? 'https://us.i.posthog.com').replace(/\/+$/, '');

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;
const recent = new Map<string, number[]>();

function allowed(req: Request): boolean {
  const caller =
    req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip')?.trim() ||
    'anonymous';
  const now = Date.now();
  if (recent.size > 4096) recent.clear();
  const stamps = (recent.get(caller) ?? []).filter((t) => t > now - WINDOW_MS);
  if (stamps.length >= MAX_PER_WINDOW) return false;
  recent.set(caller, [...stamps, now]);
  return true;
}

export async function POST(req: Request) {
  if (!key) return Response.json({ error: 'Feedback is not set up on this site.' }, { status: 503 });
  if (!allowed(req)) return Response.json({ error: 'Too many requests.' }, { status: 429 });

  let body: { url?: unknown; opinion?: unknown; message?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Expected JSON.' }, { status: 400 });
  }
  const { url, opinion, message } = body;
  if (typeof url !== 'string' || !url.startsWith('/') || url.length > 300) {
    return Response.json({ error: 'Invalid page.' }, { status: 400 });
  }
  if (opinion !== 'good' && opinion !== 'bad') return Response.json({ error: 'Invalid opinion.' }, { status: 400 });
  if (message !== undefined && (typeof message !== 'string' || message.length > 1000)) {
    return Response.json({ error: 'Invalid message.' }, { status: 400 });
  }

  const response = await fetch(`${host}/i/v0/e/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: key,
      event: 'docs_feedback',
      distinct_id: crypto.randomUUID(),
      properties: {
        $process_person_profile: false,
        $current_url: `${siteUrl}${url}`,
        page: url,
        opinion,
        message,
      },
    }),
  });
  return response.ok ? new Response(null, { status: 204 }) : Response.json({ error: 'Not recorded.' }, { status: 502 });
}
