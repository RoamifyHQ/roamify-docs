# Roamify docs

Developer docs for the Roamify eSIM API, built with Fumadocs on Next.js.

- Pages live in `content/docs/**.mdx`; sidebar order is in each folder's `meta.json`.
- Frontmatter: `title` (required), `description`, `sidebarTitle`.
- Use fumadocs-ui components in MDX: `<Callout type="info|warn|error">`, code blocks with `tab="Label"` for tabbed samples, `<ImageZoom>` for screenshots, `<Mermaid chart="..." />` for diagrams.
- Link between pages with relative `.mdx` paths or root URLs with a trailing slash.
- Site facts used by metadata and the AI files are in `site.config.mjs`.

Before pushing, run `npm run typecheck`, `npm run lint` and `npm run build`, then start the site and run `npm run check:links -- http://localhost:3000` and `npm run verify:ai -- http://localhost:3000`.
