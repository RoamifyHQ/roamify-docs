import { textHeaders } from '@/lib/ai';
import { llmsFullTxt } from '@/lib/ai-files';

export const revalidate = false;

export async function GET() {
  return new Response(await llmsFullTxt(), { headers: textHeaders('text/plain; charset=utf-8') });
}
