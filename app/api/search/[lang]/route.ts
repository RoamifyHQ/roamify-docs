import { notFound } from 'next/navigation';
import { searchIndexOf, searchLanguages } from '@/lib/search';

// The prerendered Orama index of one translated language: its real translations only.
export const revalidate = false;
export const dynamicParams = false;

export function generateStaticParams() {
  return searchLanguages().map((lang) => ({ lang }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!searchLanguages().includes(lang)) notFound();
  return searchIndexOf(lang);
}
