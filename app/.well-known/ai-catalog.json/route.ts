import { textHeaders } from '@/lib/ai';
import { aiCatalog } from '@/lib/ai-files';

export const revalidate = false;

export function GET() {
  return new Response(aiCatalog(), { headers: textHeaders('application/json; charset=utf-8') });
}
