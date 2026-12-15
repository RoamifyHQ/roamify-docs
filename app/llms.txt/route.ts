import { textHeaders } from '@/lib/ai';
import { llmsTxt } from '@/lib/ai-files';

export const revalidate = false;

export async function GET() {
  return new Response(await llmsTxt(), { headers: textHeaders('text/plain; charset=utf-8') });
}
