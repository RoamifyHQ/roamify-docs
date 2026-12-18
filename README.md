<p align="center">
  <img alt="Roamify" src="brand/readme-lockup-light.svg#gh-light-mode-only" width="280" />
  <img alt="Roamify" src="brand/readme-lockup-dark.svg#gh-dark-mode-only" width="280" />
</p>

<h1 align="center">Roamify Docs</h1>

<p align="center">
  Developer documentation for the Roamify eSIM API<br />
  eSIMs · insurance · webhooks · affiliate · exchange rates
</p>

<p align="center">
  <a href="https://docs.getroamify.com/">Docs</a>
  ·
  <a href="https://docs.getroamify.com/api-reference/">API reference</a>
  ·
  <a href="https://docs.getroamify.com/sdks/overview/">SDK guides</a>
  ·
  <a href="https://partner.getroamify.com">Partner Portal</a>
  ·
  <a href="https://www.getroamify.com/">Website</a>
  ·
  <a href="https://github.com/RoamifyHQ/roamify-docs">GitHub</a>
</p>

**Roamify** is a travel eSIM for people who want mobile data abroad without swapping a physical SIM or paying carrier roaming fees. Get connected in **200+ countries**. Buy a plan online, scan a QR code, and activate before you land. Keep your primary number for calls and texts while Roamify handles data.

This repository is the open-source source for that documentation (Next.js + Fumadocs). Use it to integrate the Roamify eSIM API into travel apps, OTAs, and partner platforms.

## Who we are

Roamify Technologies builds connectivity products for travelers and travel companies. The consumer product is a travel eSIM at [getroamify.com](https://www.getroamify.com/). The partner stack lets companies sell and manage eSIMs through APIs, vouchers, webhooks, and more.

- Instant digital delivery (QR / eSIM install flows)
- Coverage across popular travel destinations worldwide
- Clear plan options so travelers can compare data and duration
- APIs and docs so partners can embed Roamify into their own products

## What this repo covers

- Authentication and environments
- eSIM packages, orders, devices, top-ups, and vouchers
- Webhooks (usage, status, partner balance, affiliate orders)
- Travel insurance APIs
- Exchange rates and health checks
- Affiliate flows
- Official SDKs for TypeScript, Python, Go, PHP, Java, .NET, Dart, and Ruby
- The MCP server for AI assistants

Partners sign in at the [Partner Portal](https://partner.getroamify.com) for API keys. Hosted docs: [docs.getroamify.com](https://docs.getroamify.com/).

## Local development

Needs Node 22 (see `.nvmrc`).

```bash
npm install
npm run dev
```

Then open http://localhost:3000

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build (every page is prerendered) |
| `npm run typecheck` | Generates route types and runs `tsc` |
| `npm run lint` | ESLint |
| `npm run check:links -- http://localhost:3000` | Checks every internal link and anchor against a running site |
| `npm run verify:ai -- http://localhost:3000` | Checks llms.txt, llms-full.txt, sitemap and the `.md` copies cover every page |
| `ROAMIFY_SPEC_SOURCE=<path or URL> npm run sync:spec` | Replaces `public/openapi.json` with a newer spec and lists the endpoints it adds or removes |

## Project layout

The site is built with [Fumadocs](https://fumadocs.dev) on Next.js, following the same layout as [openroam-docs](https://github.com/OpenRoamHQ/openroam-docs).

| Path | What it holds |
| --- | --- |
| `content/docs/(guides)/` | The Guides tab: every guide page as `.mdx`, with `meta.json` files for sidebar order. The `(guides)` folder adds nothing to URLs. |
| `content/docs/api-reference/` | The API reference tab: folder titles and the overview; its endpoint pages are generated from `public/openapi.json` |
| `app/` | Next.js routes: the docs pages, search, the MCP server, the changelog feed, OG images and the AI files |
| `components/` | MDX components (tabs, image zoom, Mermaid, accordions, cards), search dialog, footer, WebMCP tools |
| `lib/` | Content source, shared config, markdown conversion and AI file builders |
| `site.config.mjs` | Site-level facts used by metadata, JSON-LD and the AI files |
| `public/` | Images, `openapi.json` and other static files |
| `brand/` | README lockups (light and dark) |

The API reference (`/api-reference/`) is generated from `public/openapi.json` with fumadocs-openapi: one page per endpoint and webhook event, each with a playground that sends live requests with the reader's own token through `app/api/proxy/route.ts`. Edit the spec to change it.

Each guide page that covers endpoints links to their reference pages in a callout at its top, so `check:links` catches a link that a spec change breaks. Numbered headings such as `## 1. Find the package` render as steps.

Adding a page: create the `.mdx` file under `content/docs/(guides)` with `title` (and optionally `description` and `sidebarTitle`) frontmatter, then add its name to the folder's `meta.json`.

## Environments (API)

- Development: `https://api-dev.getroamify.com`
- Production: `https://api.getroamify.com`

Details live in the Authentication and Getting Started sections of the docs.

## AI visibility (llms.txt, markdown pages, robots)

AI agents and answer engines get machine-readable versions of the docs. All of it is built from `content/docs` and `site.config.mjs` by route handlers in `app/` (using `lib/ai.ts` and `lib/ai-files.ts`) and prerendered at build time:

| URL | What it is |
| --- | --- |
| `/<page>.md` (e.g. `/esims/orders.md`, `/index.md`) | Clean markdown of every docs page, served `noindex` with the HTML page as canonical |
| `Accept: text/markdown` on any page URL | Same markdown via content negotiation (`proxy.ts`); browsers and `*/*` still get HTML |
| `/llms.txt`, `/llms-full.txt` | llmstxt.org index and every page concatenated |
| `/ai.txt` | AI usage policy |
| `/robots.txt`, `/sitemap.xml` | All AI crawlers allowed; sitemap with git-based `lastmod` |
| `/.well-known/api-catalog`, `/.well-known/ai-catalog.json`, `/.well-known/agent-skills/` | API catalog, AI catalog and the agent skill |
| `/api/mcp/` | MCP server with `search`, `list_pages` and `get_page` tools, for Claude Code, Cursor and other MCP clients |
| `/changelog/rss.xml` | RSS feed of the changelog, one item per entry |

Adding a page needs no extra step for any of these. Site-level facts (name, coverage, contact, crawler list) live in `site.config.mjs`. Run `npm run verify:ai` against a running site to check every page is covered.

## Support

- Product site: [https://www.getroamify.com/](https://www.getroamify.com/)
- Partner support: [support@getroamify.com](mailto:support@getroamify.com)

## License

See [LICENSE](./LICENSE).

## Mirror note

Mirrored to Codeberg for open access alongside the GitHub original: [Roamify-Technologies-Inc/roamify-docs](https://github.com/Roamify-Technologies-Inc/roamify-docs).
