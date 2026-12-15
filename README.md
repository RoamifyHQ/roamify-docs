# Roamify Docs

**Roamify** is a travel eSIM for people who want mobile data abroad without swapping a physical SIM or paying carrier roaming fees.

Get connected in **200+ countries**. Buy a plan online, scan a QR code, and activate before you land. Keep your primary number for calls and texts while Roamify handles data.

**Website:** [https://www.getroamify.com/](https://www.getroamify.com/)  
**Live docs:** [https://docs.getroamify.com](https://docs.getroamify.com)  
**Partner portal:** [https://partner.getroamify.com](https://partner.getroamify.com)

> This repository is the open-source source for Roamify developer documentation (Next.js + Fumadocs). Use it to integrate the Roamify eSIM API into travel apps, OTAs, and partner platforms.

## Who we are

Roamify Technologies builds connectivity products for travelers and travel companies. Our consumer product is a travel eSIM at [getroamify.com](https://www.getroamify.com/). Our partner stack lets companies sell and manage eSIMs through APIs, vouchers, webhooks, and more.

We focus on:

- Instant digital delivery (QR / eSIM install flows)
- Coverage across popular travel destinations worldwide
- Clear plan options so travelers can compare data and duration
- APIs and docs so partners can embed Roamify into their own products

## Why Roamify eSIM

- **Skip roaming bills.** Use a local-style data plan instead of expensive carrier roaming.
- **No physical SIM swap.** Install digitally and keep your existing number.
- **Activate before you fly.** Set up on Wi-Fi at home or at the airport.
- **200+ countries.** One brand for multi-country trips and single-destination plans.
- **Built for partners.** REST APIs for eSIM lifecycle, orders, packages, balance, vouchers, insurance, and exchange rates.

## Product links

| Link | What it is |
| --- | --- |
| [https://www.getroamify.com/](https://www.getroamify.com/) | Buy a travel eSIM |
| [https://docs.getroamify.com](https://docs.getroamify.com) | Hosted API documentation |
| [https://partner.getroamify.com](https://partner.getroamify.com) | Partner sign-up and API keys |
| [GitHub source](https://github.com/Roamify-Technologies-Inc/roamify-docs) | Upstream docs repository |

## What this repo covers

Developer documentation for:

- Authentication and environments
- eSIM packages, orders, devices, top-ups, and vouchers
- Webhooks (usage, status, partner balance, affiliate orders)
- Travel insurance APIs
- Exchange rates and health checks
- Affiliate flows

## Features for travelers

- Travel eSIM data plans for 200+ countries
- Instant QR activation
- Keep your number while using Roamify for data
- Plans you can buy before departure
- Support oriented around real travel needs (airport, arrival, multi-stop trips)

## Features for partners and developers

- REST API for buying and managing eSIMs
- Partner portal for API keys and account access
- Webhooks for lifecycle and usage events
- Voucher and affiliate tooling
- Optional insurance and exchange-rate endpoints
- Postman and API Dog resources linked from the docs site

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

### Environment variables

The site builds and runs with none of these. Each one turns on a feature; set them in Vercel for the production build.

| Variable | What it turns on |
| --- | --- |
| `AI_GATEWAY_API_KEY` | Ask AI, the docs chat (`app/api/chat/route.ts`), through Vercel AI Gateway. Each question is billed to the gateway account. Without it the Ask AI button is hidden. |
| `AI_GATEWAY_MODEL` | Optional. The gateway model for Ask AI, `anthropic/claude-sonnet-5.5` by default. |
| `POSTHOG_PROJECT_API_KEY` | "Was this page helpful?" at the end of every page, sent to PostHog as `docs_feedback` events. Without it the question is hidden. |
| `POSTHOG_HOST` | Optional. The PostHog ingest host, `https://us.i.posthog.com` by default. |

## Project layout

The site is built with [Fumadocs](https://fumadocs.dev) on Next.js, following the same layout as [openroam-docs](https://github.com/OpenRoamHQ/openroam-docs).

| Path | What it holds |
| --- | --- |
| `content/docs/(guides)/` | The Guides tab: every guide page as `.mdx`, with `meta.json` files for sidebar order. The `(guides)` folder adds nothing to URLs. |
| `content/docs/api-reference/` | The API reference tab: folder titles and the overview; its endpoint pages are generated from `public/openapi.json` |
| `app/` | Next.js routes: the docs pages, search, Ask AI, the MCP server, page feedback, the changelog feed, OG images and the AI files |
| `components/` | MDX components (tabs, image zoom, Mermaid, accordions, cards), search dialog, Ask AI, page feedback, footer, WebMCP tools |
| `lib/` | Content source, shared config, markdown conversion and AI file builders |
| `site.config.mjs` | Site-level facts used by metadata, JSON-LD and the AI files |
| `public/` | Images, `openapi.json` and other static files |

The API reference (`/api-reference/`) is generated from `public/openapi.json` with fumadocs-openapi: one page per endpoint and webhook event, each with a playground that sends live requests with the reader's own token through `app/api/proxy/route.ts`. Edit the spec to change it.

Each guide page that covers endpoints links to their reference pages in a callout at its top, so `check:links` catches a link that a spec change breaks. Numbered headings such as `## 1. Find the package` render as steps.

Adding a page: create the `.mdx` file under `content/docs/(guides)` with `title` (and optionally `description` and `sidebarTitle`) frontmatter, then add its name to the folder's `meta.json`.

## Environments (API)

- Development: `https://api-dev.getroamify.com`
- Production: `https://api.getroamify.com`

Details live in the Authentication and Getting Started sections of the docs.

## Support

- Product site: [https://www.getroamify.com/](https://www.getroamify.com/)
- Partner support: [support@getroamify.com](mailto:support@getroamify.com)

## License

See [LICENSE](./LICENSE).

## Mirror note

Mirrored to Codeberg for open access alongside the GitHub original: [Roamify-Technologies-Inc/roamify-docs](https://github.com/Roamify-Technologies-Inc/roamify-docs).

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
