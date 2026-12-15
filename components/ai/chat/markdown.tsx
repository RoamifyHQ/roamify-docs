'use client';
import { CodeBlock, Pre as CodePre } from '../../codeblock';
import { DynamicCodeBlock } from 'fumadocs-ui/components/dynamic-codeblock';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { Element, ElementContent, Root, RootContent } from 'hast';
import { type Components, toJsx } from 'fumadocs-core/utils/hast-to-jsx';
import { type ComponentProps, memo, useMemo, useState, type ReactNode } from 'react';
import { remark } from 'remark';
import remarkGfm from 'remark-gfm';
import remarkRehype from 'remark-rehype';
import remend from 'remend';

const processor = remark().use(remarkGfm).use(remarkRehype);
const streamProcessor = remark().use(remarkGfm).use(remarkRehype).use(rehypeWords);

const components: Partial<Components> = {
  ...defaultMdxComponents,
  pre: Pre,
  img: 'img',
};
// code is highlighted once its block settles
const liveComponents: Partial<Components> = { ...components, pre: LivePre };

/**
 * An answer in Markdown. Parses the full answer once so link and footnote definitions
 * resolve across blocks, then memoizes settled top-level HAST nodes.
 */
export function Markdown({ text, live }: { text: string; live: boolean }) {
  const source = live ? remend(text, { linkMode: 'text-only' }) : text;
  const tree = useMemo(() => {
    const p = live ? streamProcessor : processor;
    return p.runSync(p.parse(source)) as Root;
  }, [source, live]);

  const nodes = tree.children;
  return (
    <div className="prose prose-sm prose-no-margin">
      {nodes.map((node, i) => (
        <HastBlock
          key={i}
          node={node}
          live={live && i === nodes.length - 1}
          components={live && i === nodes.length - 1 ? liveComponents : components}
        />
      ))}
    </div>
  );
}

const HastBlock = memo(function HastBlock({
  node,
  live,
  components: comps,
}: {
  node: RootContent;
  live: boolean;
  components: Partial<Components>;
}) {
  // only words that stream in fade; a chat from history renders plain text
  const [streamed] = useState(live);
  const root: Root = { type: 'root', children: [node] };
  return toJsx(root, {
    components: streamed && live ? comps : components,
  }) as ReactNode;
});

function Pre({ children }: ComponentProps<'pre'>) {
  const code = codeOf(children);
  if (!code) return null;
  const lang = /language-(\S+)/.exec(code.className ?? '')?.[1] ?? 'text';

  return <DynamicCodeBlock lang={lang === 'mdx' ? 'md' : lang} code={code.children.trimEnd()} />;
}

function LivePre({ children }: ComponentProps<'pre'>) {
  const code = codeOf(children);
  if (!code) return null;

  return (
    <CodeBlock className="my-0">
      <CodePre>
        <code>{code.children.trimEnd()}</code>
      </CodePre>
    </CodeBlock>
  );
}

function codeOf(children: unknown) {
  const props = (children as { props?: ComponentProps<'code'> } | undefined)?.props;
  if (typeof props?.children === 'string') return props as { children: string; className?: string };
}

function rehypeWords() {
  const split = (parent: Root | Element) => {
    for (let i = 0; i < parent.children.length; i++) {
      const node = parent.children[i];
      if (node.type === 'element' && node.tagName !== 'pre') split(node);
      if (node.type !== 'text') continue;

      const words: ElementContent[] = [];
      for (const word of node.value.split(/(?=\s)/)) {
        if (word.length === 0) continue;
        words.push({
          type: 'element',
          tagName: 'span',
          properties: { className: ['motion-safe:animate-fd-fade-in'] },
          children: [{ type: 'text', value: word }],
        });
      }

      parent.children.splice(i, 1, ...words);
      i += words.length - 1;
    }
  };

  return (tree: Root) => split(tree);
}
