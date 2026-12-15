import { textHeaders } from '@/lib/ai';
import { agentSkillsIndex } from '@/lib/ai-files';

export const revalidate = false;

export async function GET() {
  return new Response(await agentSkillsIndex(), { headers: textHeaders('application/json; charset=utf-8') });
}
