import { textHeaders } from '@/lib/ai';
import { aiTxt } from '@/lib/ai-files';

export const revalidate = false;

export async function GET() {
  return new Response(await aiTxt(), { headers: textHeaders('text/plain; charset=utf-8') });
}
