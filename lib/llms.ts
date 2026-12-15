import 'server-only';

import { llms } from 'fumadocs-core/source';
import { getAiPage } from './ai';
import { defaultLanguage } from './i18n';
import { source } from './source';

/**
 * Pages as Markdown for the docs MCP server, the same text as each page's `.md` copy
 * (built by lib/ai.ts), so agents read one version of the docs wherever they look.
 */
export const docsLlms = llms(source, {
  // English only: other languages are for readers of the site.
  filter: (page) => page.locale === undefined || page.locale === defaultLanguage,
  async renderPage(page) {
    const ai = await getAiPage(page.slugs);
    return ai?.markdown ?? `# ${page.data.title ?? page.url}\n`;
  },
});
