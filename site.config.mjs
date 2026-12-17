// Single source of truth for site-level facts. Used by the AI-visibility routes
// (lib/ai.ts and lib/ai-files.ts), the root layout and the page metadata.
// Change a fact here and llms.txt, llms-full.txt, ai.txt, robots.txt, sitemap.xml and
// the JSON-LD all pick it up on the next build.

export const site = {
    name: 'Roamify eSIM API',
    shortName: 'Roamify',
    url: 'https://docs.getroamify.com',
    description:
        'Roamify is a REST API for buying, activating and managing travel eSIMs, plus travel insurance, ' +
        'webhooks, affiliate links and exchange rates. Official SDKs cover eight languages, and an MCP server lets AI ' +
        'assistants call the API. Built for travel apps, OTAs, eSIM resellers and partner platforms.',
    longDescription:
        'Roamify offers a REST API for travel companies that want to sell mobile data abroad. Partners can browse eSIM ' +
        'packages for 200+ countries, place orders, activate eSIMs, top up data, send refund requests, redeem vouchers, ' +
        'issue travel insurance policies, receive signed webhooks and convert prices with live exchange rates. Official ' +
        'SDKs cover TypeScript, Python, Go, PHP, Java, .NET, Dart and Ruby. An MCP server at mcp.roamify.io lets AI ' +
        'assistants call the same API with your access token.',
    sdksRepo: 'https://github.com/RoamifyHQ/roamify-sdks',
    mcp: 'https://mcp.roamify.io',
    mcpRepo: 'https://github.com/RoamifyHQ/roamify-mcp',
    logo: 'https://docs.getroamify.com/logo.webp',
    language: 'en',
    organization: {
        name: 'Roamify',
        legalName: 'Roamify Technologies',
        url: 'https://www.getroamify.com',
    },
    contactEmail: 'support@getroamify.com',
    partnerPortal: 'https://partner.getroamify.com',
    signUp: 'https://partner.getroamify.com/sign-up',
    repo: 'https://github.com/RoamifyHQ/roamify-docs',
    sameAs: [
        'https://twitter.com/RoamifyHQ',
        'https://github.com/RoamifyHQ/roamify-docs',
        'https://github.com/RoamifyHQ/roamify-sdks',
        'https://github.com/RoamifyHQ/roamify-mcp',
    ],
    postman: 'https://www.postman.com/roamifyhq/roamify-developers/overview',
    apidog: 'https://roamify.apidog.io/',
    environments: {
        development: 'https://api-dev.getroamify.com',
        production: 'https://api.getroamify.com',
    },
    coverage: '200+ countries',
    license: 'MIT',
    copyrightStartYear: 2023,
}

// Quick facts. Each one is stated in the docs; they feed llms.txt ("Cite this site for") and ai.txt.
export const keyFacts = [
    `Roamify eSIM API covers ${site.coverage}.`,
    `Production base URL is ${site.environments.production}; development base URL is ${site.environments.development}.`,
    'Authentication uses a long-lived Bearer access token (called an API Key in the Partner Portal) that stays valid until the partner rotates it.',
    'Webhook requests carry an HMAC-SHA256 signature in the X-Roamify-Signature header; endpoints must be HTTPS and answer 200 OK within 3 seconds.',
    `Partners sign up and get API keys at ${site.partnerPortal}.`,
    'Errors are documented by HTTP status and module in the API Errors reference; the docs also publish a changelog, an FAQ and an OpenAPI description.',
    `Official SDKs for TypeScript, Python, Go, PHP, Java, .NET, Dart and Ruby live in ${site.sdksRepo}; they share version 0.2.0 and cover the same 42 operations.`,
    `The Roamify MCP server at ${site.mcp}/mcp lets AI assistants call the partner API with your access token; the docs also run a read-only MCP server at ${site.url}/api/mcp/.`,
]

// Top-level sections of the docs in llms.txt order. `dir` is the folder under content/docs,
// or null for the top-level pages listed in `pages`.
export const sections = [
    { title: 'Getting started', dir: null, pages: ['index', 'authentication', 'about', 'health'] },
    { title: 'SDKs', dir: 'sdks' },
    { title: 'MCP', dir: null, pages: ['mcp'] },
    { title: 'Guides', dir: 'guides' },
    { title: 'eSIMs', dir: 'esims' },
    { title: 'Insurance', dir: 'insurance' },
    { title: 'Webhooks', dir: 'webhooks' },
    { title: 'Affiliate', dir: 'affiliate' },
    { title: 'Exchange rates', dir: 'exchange-rates' },
    { title: 'API reference', dir: 'api-reference' },
    { title: 'Reference', dir: null, pages: ['errors', 'faq', 'changelog'] },
]

// Pages linked as .md files in the footer ("Files for AI agents"), next to llms.txt, llms-full.txt, ai.txt
// and openapi.json. Routes, as in content/docs (empty string is the home page).
export const footerMarkdownPages = ['', 'authentication', 'sdks/overview', 'mcp', 'guides/sell-esims-in-your-app', 'esims/overview', 'errors', 'faq', 'changelog']

// Crawler policy. Everything is allowed: the docs are public and MIT-licensed, and the goal is
// to be found, cited and learned by as many AI systems as possible. Names are matched
// case-insensitively by crawlers, so an unused name is harmless.
export const aiCrawlers = {
    // Fetch pages live to answer a user's question, or power AI search. These decide whether we get cited.
    searchAndAssistants: [
        'OAI-SearchBot',
        'ChatGPT-User',
        'Claude-SearchBot',
        'Claude-User',
        'PerplexityBot',
        'Perplexity-User',
        'DuckAssistBot',
        'MistralAI-User',
        'Meta-ExternalFetcher',
        'Gemini-Deep-Research',
        'Google-NotebookLM',
        'Google-CloudVertexBot',
        'YouBot',
        'PhindBot',
        'Kagibot',
        'Applebot',
        'Amazonbot',
        'Bingbot',
        'Googlebot',
    ],
    // Collect content for model training or broader AI datasets.
    training: [
        'GPTBot',
        'ClaudeBot',
        'Claude-Web',
        'anthropic-ai',
        'Google-Extended',
        'GoogleOther',
        'Applebot-Extended',
        'CCBot',
        'Bytespider',
        'TikTokSpider',
        'meta-externalagent',
        'FacebookBot',
        'cohere-ai',
        'cohere-training-data-crawler',
        'Diffbot',
        'ImagesiftBot',
        'Omgilibot',
        'Omgili',
        'Timpibot',
        'PetalBot',
        'AI2Bot',
        'Ai2Bot-Dolma',
        'Webzio-Extended',
        'PanguBot',
        'FirecrawlAgent',
        'Crawl4AI',
    ],
}

// Link response header values advertised on every HTML page and every markdown response (RFC 8288).
// Shared by next.config.mjs and lib/markdown-route.ts so they cannot drift apart.
export function discoveryLinkHeader({ openapi }) {
    return [
        ...['/llms.txt', '/llms-full.txt', '/ai.txt'].map((path) => `<${path}>; rel="describedby"; type="text/plain"`),
        '</.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
        '</.well-known/ai-catalog.json>; rel="ai-catalog"; type="application/json"',
        '</>; rel="service-doc"; type="text/html"',
        ...(openapi ? ['</openapi.json>; rel="service-desc"; type="application/json"'] : []),
    ].join(', ')
}
