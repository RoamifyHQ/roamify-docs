'use client';

import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { cn } from '@/lib/cn';
import { buttonVariants } from '@/components/ui/button';

type Opinion = 'good' | 'bad';

/**
 * "Was this page helpful?" under each page. The answer goes to /api/feedback/, which passes it to
 * PostHog as a `docs_feedback` event. Nothing identifies the reader: no cookie and no person profile.
 */
export function PageFeedback({ url }: { url: string }) {
  const [opinion, setOpinion] = useState<Opinion | null>(null);
  const [message, setMessage] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');

  async function send(event?: FormEvent) {
    event?.preventDefault();
    if (!opinion) return;
    setState('sending');
    try {
      const response = await fetch('/api/feedback/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, opinion, message: message.trim() || undefined }),
      });
      setState(response.ok ? 'sent' : 'failed');
    } catch {
      setState('failed');
    }
  }

  if (state === 'sent') {
    return <p className="mt-8 border-t pt-6 text-sm text-fd-muted-foreground">Thanks for the feedback.</p>;
  }

  return (
    <form onSubmit={send} className="mt-8 flex flex-col gap-3 border-t pt-6 text-sm">
      <div className="flex flex-row flex-wrap items-center gap-2">
        <span className="me-2 font-medium">Was this page helpful?</span>
        {(['good', 'bad'] as const).map((value) => {
          const Icon = value === 'good' ? ThumbsUp : ThumbsDown;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={opinion === value}
              onClick={() => setOpinion(value)}
              className={cn(
                buttonVariants({ variant: 'secondary', size: 'sm' }),
                'gap-1.5 rounded-full px-3',
                opinion === value && 'bg-fd-accent text-fd-accent-foreground',
              )}
            >
              <Icon className="size-3.5" aria-hidden />
              {value === 'good' ? 'Yes' : 'No'}
            </button>
          );
        })}
      </div>
      {opinion ? (
        <>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder={opinion === 'good' ? 'What helped? (optional)' : 'What was missing or wrong? (optional)'}
            className="w-full resize-y rounded-lg border bg-fd-secondary/50 p-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-fd-ring"
          />
          <p className="text-xs text-fd-muted-foreground">Please don&apos;t include API keys or personal details.</p>
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={state === 'sending'}
              className={cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'rounded-full px-4')}
            >
              {state === 'sending' ? 'Sending...' : 'Send feedback'}
            </button>
            {state === 'failed' ? <span className="text-fd-muted-foreground">Sending failed. Try again.</span> : null}
          </div>
        </>
      ) : null}
    </form>
  );
}
