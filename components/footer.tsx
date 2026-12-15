import { uiOf } from '@/lib/i18n/ui';
import { footerMarkdownPages, site } from '../site.config.mjs';

// Plain links to the machine-readable files: useful to people, and a discovery path for crawlers that
// follow links but not headers.
const aiFiles = [
  { label: 'llms.txt', href: '/llms.txt' },
  { label: 'llms-full.txt', href: '/llms-full.txt' },
  { label: 'ai.txt', href: '/ai.txt' },
  { label: 'openapi.json', href: '/openapi.json' },
  ...footerMarkdownPages.map((route: string) => ({
    label: route === '' ? 'index.md' : `${route}.md`,
    href: route === '' ? '/index.md' : `/${route}.md`,
  })),
];

export function Footer({ lang = 'en' }: { lang?: string }) {
  const heading = uiOf(lang)['site.aiFiles'];
  return (
    <footer className="border-t bg-fd-card text-fd-card-foreground">
      <div className="mx-auto flex w-full max-w-(--fd-layout-width) flex-col items-start gap-6 px-6 py-10">
        <nav aria-label={heading}>
          <h2 className="mb-3 text-sm font-semibold">{heading}</h2>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {aiFiles.map((file) => (
              <li key={file.href}>
                <a
                  href={file.href}
                  className="text-fd-muted-foreground underline-offset-4 hover:text-fd-foreground hover:underline"
                >
                  {file.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="text-sm text-fd-muted-foreground">
          © {site.copyrightStartYear}-{new Date().getFullYear()}{' '}
          <a href={site.url} className="hover:text-fd-foreground">
            Roamify
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
