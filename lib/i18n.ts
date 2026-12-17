import { defineI18n } from 'fumadocs-core/i18n';

/**
 * The docs languages: the same 54 locales as the Roamify store (roamify-web/messages). English is the
 * default and keeps its URLs without a prefix (/esims/orders/); every other language lives under its
 * code (/zh/esims/orders/). A translation sits beside the English file as `page.<code>.mdx` and
 * `meta.<code>.json`. A page with no translation is shown in English, with a notice.
 */
export const languages = [
  'en', 'ar', 'az', 'bs', 'cs', 'da', 'de', 'el', 'es', 'et', 'fa', 'fi', 'fil', 'fr', 'ha', 'he',
  'hi', 'hr', 'hy', 'id', 'is', 'it', 'ja', 'ka', 'kk', 'kn', 'ko', 'ku', 'ky', 'lv', 'mg', 'mk',
  'ms', 'nl', 'no', 'pl', 'pt', 'ro', 'ru', 'so', 'sq', 'sr', 'sv', 'tg', 'th', 'tk', 'tr', 'uk',
  'ur', 'uz', 'vi', 'zh-Hant', 'zh', 'zu',
] as const;

export type Language = (typeof languages)[number];

export const defaultLanguage: Language = 'en';

export const i18n = defineI18n<Language>({
  languages: [...languages],
  defaultLanguage,
  hideLocale: 'default-locale',
  parser: 'dot',
});

/** Written right to left. */
const rtl = new Set<string>(['ar', 'fa', 'he', 'ur']);

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (languages as readonly string[]).includes(value);
}

export function dirOf(lang: string): 'rtl' | 'ltr' {
  return rtl.has(lang) ? 'rtl' : 'ltr';
}

/**
 * BCP 47 tag for `<html lang>` and for hreflang. English stays `en-US`. Every other code is the
 * locale id used by the Roamify store, including `fil`, `no`, `zh` and `zh-Hant`. Next.js writes
 * the tag as `hreflang` in the document head and in sitemap `xhtml:link` elements. The codes are
 * left as the store sends them: renaming one would change every translated URL.
 */
export function htmlLangOf(lang: string): string {
  return lang === defaultLanguage ? 'en-US' : lang;
}

/** A site path in `lang`: `/` + path for English, `/<lang>` + path for the rest. */
export function localePath(lang: string, path: string): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  if (lang === defaultLanguage) return p;
  return p === '/' ? `/${lang}/` : `/${lang}${p}`;
}

/**
 * A link in a page of `lang`: a docs page link (`/esims/orders/#top`) gets the language prefix, so a
 * reader stays in their language. Files (`/openapi.json`, `/esims/orders.md`), API and machine routes,
 * the English API reference, and links that already name a language are left alone.
 */
export function localizeHref(lang: string, href: string | undefined): string | undefined {
  if (!href || lang === defaultLanguage) return href;
  if (!href.startsWith('/') || href.startsWith('//')) return href;
  const path = href.replace(/[?#].*$/, '');
  const bare = path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
  if (bare === '/api-reference' || bare.startsWith('/api-reference/')) return href;
  const first = path.split('/')[1] ?? '';
  if (isLanguage(first)) return href;
  if (/^\/(api|og|llms\.mdx|md-accept|\.well-known)(\/|$)/.test(path)) return href;
  if (/\.[a-zA-Z0-9]+$/.test(path)) return href;
  return href === '/' ? `/${lang}/` : `/${lang}${href}`;
}
