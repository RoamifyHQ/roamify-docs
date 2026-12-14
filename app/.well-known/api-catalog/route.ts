import { textHeaders } from '@/lib/ai';
import { apiCatalog } from '@/lib/ai-files';

export const revalidate = false;

export function GET() {
  return new Response(apiCatalog(), { headers: textHeaders('application/linkset+json') });
}
