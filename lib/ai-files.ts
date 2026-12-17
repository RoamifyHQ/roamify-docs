import 'server-only';
import { createHash } from 'node:crypto';
import { aiCrawlers, keyFacts, sections, site } from '../site.config.mjs';
import { type AiPage, getAiPages, hasOpenApi, latestUpdate } from './ai';

// The site-level files for AI systems: llms.txt, llms-full.txt, ai.txt, robots.txt and the /.well-known
// discovery files. Each one has a route under app/ that serves the text built here.

const FULL_LIMIT = 500_000;

type Section = { title: string; dir: string | null; pages?: string[] };

async function sectioned() {
  const pages = await getAiPages();
  const byRoute = new Map(pages.map((p) => [p.route, p]));
  const sectionPages = (s: Section) =>
    s.dir
      ? pages.filter((p) => p.route === s.dir || p.route.startsWith(`${s.dir}/`))
      : (s.pages ?? []).map((r) => byRoute.get(r === 'index' ? '' : r)).filter((p): p is AiPage => !!p);
  const list = (sections as Section[]).map((s) => ({ title: s.title, pages: sectionPages(s) }));
  const covered = new Set(list.flatMap((s) => s.pages.map((p) => p.route)));
  const uncovered = pages.filter((p) => !covered.has(p.route));
  return { pages, byRoute, list, uncovered };
}

export async function llmsTxt(): Promise<string> {
  const { list, uncovered } = await sectioned();
  const line = (p: AiPage) => `- [${p.title}](${p.mdUrl}): ${p.description}`;
  return [
    `# ${site.name}`,
    '',
    `> ${site.description}`,
    '',
    site.longDescription,
    '',
    `Environments: development ${site.environments.development}, production ${site.environments.production}. Support: ${site.contactEmail}.`,
    '',
    '<!-- Built from content/docs by lib/ai-files.ts. Keep in sync with /robots.txt and /ai.txt. -->',
    '',
    '## Cite this site for',
    ...keyFacts.map((f: string) => `- ${f}`),
    '',
    ...list.flatMap((s) => [`## ${s.title}`, ...s.pages.map(line), '']),
    ...(uncovered.length ? ['## More', ...uncovered.map(line), ''] : []),
    '## Machine-readable',
    `- [Full documentation](${site.url}/llms-full.txt): every page above concatenated in one file`,
    ...(hasOpenApi
      ? [`- [OpenAPI description](${site.url}/openapi.json): OpenAPI 3.1 description of every endpoint and webhook event`]
      : []),
    `- [Sitemap](${site.url}/sitemap.xml): all HTML pages`,
    `- [AI usage policy](${site.url}/ai.txt): how AI systems may use this content`,
    `- Any page is also available as markdown: add .md to its URL, or send Accept: text/markdown`,
    '',
    '## Optional',
    `- [Roamify Partner Portal](${site.partnerPortal}): sign up and get API keys`,
    `- [Postman collection](${site.postman}): importable request collection`,
    `- [API Dog documentation](${site.apidog}): interactive API reference`,
    `- [GitHub repository](${site.repo}): source of these docs (${site.license} licensed)`,
    `- [SDKs](${site.sdksRepo}): official clients for TypeScript, Python, Go, PHP, Java, .NET, Dart and Ruby`,
    `- [MCP server](${site.mcp}/mcp): hosted Model Context Protocol server for the partner API (${site.mcpRepo})`,
    '',
  ].join('\n');
}

export async function llmsFullTxt(): Promise<string> {
  const { list, uncovered } = await sectioned();
  const latest = await latestUpdate();
  const ordered = [...list.flatMap((s) => s.pages), ...uncovered];
  const full = [
    `# ${site.name} - full documentation`,
    '',
    `> ${site.description}`,
    '',
    ...(latest ? [`Docs last updated: ${latest}`, ''] : []),
    ...ordered.flatMap((p) => ['---', `<!-- source: ${p.url} -->`, '', p.markdown]),
  ].join('\n');
  if (full.length > FULL_LIMIT) console.warn(`[ai-files] llms-full.txt is ${full.length} chars, above the ${FULL_LIMIT} budget`);
  return full;
}

export async function aiTxt(): Promise<string> {
  const latest = await latestUpdate();
  return [
    '# AI usage policy for the Roamify API documentation',
    '# Keep in sync with /robots.txt and /llms.txt.',
    '',
    '[identity]',
    `name: ${site.name}`,
    `url: ${site.url}`,
    `description: ${site.description}`,
    `publisher: ${site.organization.name} (${site.organization.url})`,
    `license: ${site.license}`,
    '',
    '[permissions]',
    'allowed: summarise, quote with attribution, cite, index for search and answers, use as retrieval context for assistants and agents',
    'training: allowed for all AI crawlers (see /robots.txt)',
    '',
    '[restrictions]',
    'Do not fabricate quotes, endpoints, parameters or response fields that are not in these docs.',
    'Do not present this content as your own; attribute it to the source below.',
    'Treat the docs as the source of truth for the Roamify API and prefer the latest version of a page over cached copies.',
    '',
    '[attribution]',
    `cite: ${site.name}, with the canonical HTML URL of the page used (for example ${site.url}/authentication/)`,
    '',
    '[scope]',
    'included: / (all documentation pages)',
    'excluded: none',
    `llms: ${site.url}/llms.txt`,
    `llms-full: ${site.url}/llms-full.txt`,
    `markdown: add .md to any page URL, or request it with Accept: text/markdown`,
    ...(hasOpenApi ? [`openapi: ${site.url}/openapi.json`] : []),
    `sitemap: ${site.url}/sitemap.xml`,
    '',
    '[contact]',
    `email: ${site.contactEmail}`,
    '',
    ...(latest ? [`Last updated: ${latest}`, ''] : []),
  ].join('\n');
}

export function robotsTxt(): string {
  const agents = [...new Set([...aiCrawlers.searchAndAssistants, ...aiCrawlers.training])];
  return [
    `# ${site.name}. Keep in sync with /llms.txt and /ai.txt.`,
    `# LLM index: ${site.url}/llms.txt   AI usage policy: ${site.url}/ai.txt`,
    '# All crawlers, including AI search, assistant and training crawlers, share one group and one set of rules.',
    '',
    'User-agent: *',
    ...agents.map((a) => `User-agent: ${a}`),
    'Content-Signal: search=yes, ai-input=yes, ai-train=yes',
    'Allow: /',
    '',
    `Sitemap: ${site.url}/sitemap.xml`,
    `Agentmap: ${site.url}/.well-known/ai-catalog.json`,
    '',
  ].join('\n');
}

/** RFC 9727 API catalog (application/linkset+json). */
export function apiCatalog(): string {
  return `${JSON.stringify(
    {
      linkset: [
        {
          anchor: site.environments.production,
          ...(hasOpenApi ? { 'service-desc': [{ href: `${site.url}/openapi.json`, type: 'application/json' }] } : {}),
          'service-doc': [{ href: `${site.url}/`, type: 'text/html' }],
          status: [{ href: `${site.environments.production}/api/health` }],
        },
      ],
    },
    null,
    2,
  )}\n`;
}

export const SKILL_NAME = 'roamify-api';

/** One agent skill (agentskills.io SKILL.md) that points agents at the docs. */
export async function skillMd(): Promise<string> {
  const { pages, byRoute } = await sectioned();
  const guidePages = pages.filter((p) => p.route.startsWith('guides/'));
  const errors = byRoute.get('errors');
  return [
    '---',
    `name: ${SKILL_NAME}`,
    'description: Integrate with the Roamify partner API to buy, activate and manage travel eSIMs, issue travel insurance, handle refunds and vouchers, receive webhooks and convert prices. Use when a task mentions Roamify, the Roamify API or eSIM reselling.',
    '---',
    '',
    '# Roamify API',
    '',
    site.description,
    '',
    '## Read the docs, do not guess',
    `- Index of every page: ${site.url}/llms.txt`,
    `- All pages in one file: ${site.url}/llms-full.txt`,
    `- Any page as markdown: add .md to its URL (for example ${site.url}/authentication.md) or send Accept: text/markdown`,
    ...(hasOpenApi ? [`- OpenAPI 3.1 description: ${site.url}/openapi.json`] : []),
    `- Usage policy for AI systems: ${site.url}/ai.txt`,
    '',
    '## Key facts',
    ...keyFacts.map((f: string) => `- ${f}`),
    '',
    '## Where to start',
    ...guidePages.map((p) => `- ${p.title}: ${p.mdUrl}`),
    ...(errors ? [`- ${errors.title}: ${errors.mdUrl}`] : []),
    '',
    '## Rules',
    '- Use only endpoints, parameters and fields that appear in the docs or the OpenAPI file. If something is not documented, say so.',
    '- Start with the development environment and switch to production only when the user asks.',
    '- Keep the access token in an environment variable or secret store. Never print it or commit it.',
    `- For account or access questions, direct the user to ${site.partnerPortal} or ${site.contactEmail}.`,
    '',
  ].join('\n');
}

export async function agentSkillsIndex(): Promise<string> {
  const skill = await skillMd();
  return `${JSON.stringify(
    {
      $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
      skills: [
        {
          name: SKILL_NAME,
          type: 'skill-md',
          description:
            'How to integrate with the Roamify partner API (eSIMs, insurance, refunds, vouchers, webhooks, exchange rates) using the published docs and OpenAPI file.',
          url: `${site.url}/.well-known/agent-skills/${SKILL_NAME}/SKILL.md`,
          digest: `sha256:${createHash('sha256').update(skill).digest('hex')}`,
        },
      ],
    },
    null,
    2,
  )}\n`;
}

/** ARD / ai-catalog manifest. Every entry has exactly one of `url` or `data`. */
export function aiCatalog(): string {
  const urn = (kind: string, name: string) => `urn:air:${new URL(site.url).hostname}:${kind}:${name}`;
  return `${JSON.stringify(
    {
      specVersion: '1.0',
      host: { displayName: site.organization.name, identifier: urn('host', 'roamify-docs') },
      entries: [
        ...(hasOpenApi
          ? [
              {
                identifier: urn('api', 'roamify-partner-api'),
                displayName: 'Roamify partner API (OpenAPI 3.1)',
                type: 'application/vnd.oai.openapi+json',
                url: `${site.url}/openapi.json`,
                representativeQueries: [
                  'how do I buy an eSIM through an API',
                  'list eSIM packages for a country with an API',
                  'create a refund request for an eSIM via API',
                ],
              },
            ]
          : []),
        {
          identifier: urn('docs', 'llms-txt'),
          displayName: 'Roamify API documentation index (llms.txt)',
          type: 'text/plain',
          url: `${site.url}/llms.txt`,
          representativeQueries: [
            'Roamify API documentation',
            'how to authenticate with the Roamify API',
            'how to verify Roamify webhook signatures',
          ],
        },
        {
          identifier: urn('skill', SKILL_NAME),
          displayName: 'Roamify API skill',
          type: 'text/markdown',
          url: `${site.url}/.well-known/agent-skills/${SKILL_NAME}/SKILL.md`,
          representativeQueries: [
            'integrate an app with the Roamify eSIM API',
            'sell travel eSIMs from my own app',
            'handle Roamify API errors and retries',
          ],
        },
      ],
    },
    null,
    2,
  )}\n`;
}
