import { textHeaders } from '@/lib/ai';
import { skillMd } from '@/lib/ai-files';

export const revalidate = false;

export async function GET() {
  return new Response(await skillMd(), { headers: textHeaders('text/markdown; charset=utf-8') });
}
