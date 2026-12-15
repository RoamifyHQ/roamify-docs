'use client';

import { createContext, use, type ReactNode } from 'react';
import en from '@/lib/i18n/ui/en.json';

type SiteKey = Extract<keyof typeof en, `site.${string}`>;
type SiteStrings = Partial<Record<SiteKey, string>>;

const SiteStringsContext = createContext<SiteStrings>({});

/** The site.* strings of the page's language, for client components (lib/i18n/ui/<lang>.json). */
export function SiteStringsProvider({ value, children }: { value: SiteStrings; children: ReactNode }) {
  return <SiteStringsContext value={value}>{children}</SiteStringsContext>;
}

/** A site string in the page's language, English when missing. */
export function useSiteString(key: SiteKey): string {
  return use(SiteStringsContext)[key] ?? en[key];
}
