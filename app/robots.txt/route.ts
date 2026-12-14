import { textHeaders } from '@/lib/ai';
import { robotsTxt } from '@/lib/ai-files';

// A route instead of app/robots.ts, which cannot write the Content-Signal and Agentmap lines.
export const revalidate = false;

export function GET() {
  return new Response(robotsTxt(), { headers: textHeaders('text/plain; charset=utf-8') });
}
