'use client';

import { useEffect, useRef } from 'react';
import type { RequestError } from '@/lib/request';
import type { Text } from '@/lib/text';

interface ResultAreaProps {
  text: Text;
  busy: boolean;
  error: RequestError | null;
  // Shown until there is a result
  preview: React.ReactNode;
  children: React.ReactNode;
}

export default function ResultArea({ text, busy, error, preview, children }: ResultAreaProps) {
  const ref = useRef<HTMLDivElement>(null);
  const hasNews = busy || Boolean(error) || Boolean(children);

  // On a phone the result starts below the screen, so bring it into view
  useEffect(() => {
    if (!hasNews || window.matchMedia('(min-width: 1024px)').matches) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    ref.current?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }, [hasNews, busy]);

  return (
    <div ref={ref} aria-live="polite" aria-busy={busy} className="scroll-mt-4">
      {busy ? (
        <div className="bubble inline-flex items-center gap-3 rounded-es-md bg-sunken text-muted">
          <span className="typing flex gap-1" aria-hidden="true">
            <span className="size-2 rounded-full bg-current" />
            <span className="size-2 rounded-full bg-current" />
            <span className="size-2 rounded-full bg-current" />
          </span>
          {text.working}
        </div>
      ) : error ? (
        <p role="alert" className="bubble rounded-es-md border border-danger/40 bg-surface text-danger">
          {text.errors[error]}
        </p>
      ) : (
        (children ?? preview)
      )}
    </div>
  );
}
