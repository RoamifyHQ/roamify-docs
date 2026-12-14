import type { OperationOutput, PagesBuilder, WebhookOutput } from 'fumadocs-openapi';

/** `getEsimPackages` to `get-esim-packages`, `eSIM Catalog` to `esim-catalog`. */
export function kebabCase(text: string): string {
  return text
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
}

/** A tag such as `eSIM Catalog` becomes the folder `esim-catalog`. */
export function tagFolder(tag: string): string {
  return tag
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

type Output = Omit<OperationOutput, 'path'> | Omit<WebhookOutput, 'path'>;

/**
 * The path of an API reference page under /api-reference: `<tag>/<operationId>` in kebab case,
 * such as `esim-catalog/get-esim-packages`, and `webhooks/<event>` for webhook events.
 */
export function apiReferencePageName(this: PagesBuilder, output: Output): string {
  if (output.type === 'webhook') return `webhooks/${kebabCase(output.item.name)}`;

  const { path, method } = output.item;
  const operation = this.document.paths?.[path]?.[method];
  const tag = operation?.tags?.[0] ?? 'other';
  const operationId = operation?.operationId ?? `${method}-${path}`;
  return `${tagFolder(tag)}/${kebabCase(operationId)}`;
}
