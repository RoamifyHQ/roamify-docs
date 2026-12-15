import { searchIndexOf } from '@/lib/search';
import { defaultLanguage } from '@/lib/i18n';

// The prerendered Orama index of the English pages, read by the search dialog in the browser.
// Each translated language has its own at /api/search/<lang>/, so a reader downloads only the
// indexes of their own language and English.
export const revalidate = false;

export function GET() {
  return searchIndexOf(defaultLanguage);
}
