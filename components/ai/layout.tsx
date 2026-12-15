'use client';
import { DocsLayout as Layout, type DocsLayoutProps } from 'fumadocs-ui/layouts/docs';
import { AIChat, AIChatPanel, AIChatTrigger, useAIChat } from './search';

/**
 * The docs layout, with Ask AI when it is switched on (`askAi`, true when AI_GATEWAY_API_KEY is set
 * at build time). Guides and API reference are sidebar roots, switched from the sidebar dropdown.
 */
export function DocsLayout({ askAi, ...props }: DocsLayoutProps & { askAi: boolean }) {
  if (!askAi) return <Layout {...props} tabMode="auto" />;
  return (
    <AIChat>
      <ChatLayout {...props} />
    </AIChat>
  );
}

function ChatLayout(props: DocsLayoutProps) {
  const { open, setOpen } = useAIChat();

  return (
    <>
      <Layout {...props} tabMode="auto" aiChat={{ open, onOpenChange: setOpen, panel: <AIChatPanel /> }} />
      <AIChatTrigger />
    </>
  );
}
