# Roamify docs

Developer docs for the Roamify eSIM API, built with Fumadocs on Next.js.

- Guide pages live in `content/docs/(guides)/**.mdx` (the Guides tab); sidebar order is in each folder's `meta.json`. The API reference tab is generated from `public/openapi.json`.
- Frontmatter: `title` (required), `description`, `sidebarTitle`.
- Use fumadocs-ui components in MDX: `<Callout type="info|warn|error">`, code blocks with `tab="Label"` for tabbed samples, `<ImageZoom>` for screenshots, `<Mermaid chart="..." />` for diagrams, `<Accordions>`/`<Accordion title id>` for FAQ questions, `<Cards>`/`<Card title href>` (one per line) for link cards, and numbered headings (`## 1. Title`) for steps. A new component also needs a rule in `lib/markdown.ts`, so the `.md` copies stay plain Markdown.
- Link between pages with relative `.mdx` paths or root URLs with a trailing slash.
- Site facts used by metadata and the AI files are in `site.config.mjs`.

Before pushing, run `npm run typecheck`, `npm run lint` and `npm run build`, then start the site and run `npm run check:links -- http://localhost:3000` and `npm run verify:ai -- http://localhost:3000`.
