import defaultMdxComponents from 'fumadocs-ui/mdx';
import { Accordion, Accordions } from 'fumadocs-ui/components/accordion';
import { ImageZoom } from 'fumadocs-ui/components/image-zoom';
import { Tab, Tabs } from 'fumadocs-ui/components/tabs';
import type { ComponentProps, ReactNode } from 'react';
import type { MDXComponents } from 'mdx/types';
import { Card } from 'fumadocs-ui/components/card';
import { localizeHref } from '@/lib/i18n';
import { Mermaid } from './mermaid';

/**
 * The MDX components of a page. In a page of another language than English, `lang` makes links and
 * cards to docs pages keep the reader in that language (lib/i18n.ts, localizeHref).
 */
export function getMDXComponents(components?: MDXComponents, lang = 'en') {
  const A = (components?.a ?? defaultMdxComponents.a) as (props: ComponentProps<'a'>) => ReactNode;
  return {
    ...defaultMdxComponents,
    // Markdown images open full size on click.
    img: (props: ComponentProps<'img'>) => (
      <ImageZoom {...(props as ComponentProps<typeof ImageZoom>)} />
    ),
    Accordion,
    Accordions,
    ImageZoom,
    Mermaid,
    Tab,
    Tabs,
    ...components,
    a: (props: ComponentProps<'a'>) => <A {...props} href={localizeHref(lang, props.href)} />,
    Card: (props: ComponentProps<typeof Card>) => <Card {...props} href={localizeHref(lang, props.href)} />,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
