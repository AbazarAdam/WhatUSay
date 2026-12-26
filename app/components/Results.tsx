'use client';

import { useEffect, useRef } from 'react';
import InfoTip from '@/app/components/InfoTip';

export interface AnalysisResult {
  interruptions: number;
  iCount: number;
  youCount: number;
  iYouRatio: number | null;
  sentimentSummary: string;
  reframeSuggestion: string;
}

function describeFocus({ iCount, iYouRatio }: AnalysisResult) {
  if (iYouRatio === null) {
    return iCount === 0
      ? 'No "I" or "you" words were found.'
      : 'Nobody said "you", so there is nothing to compare.';
  }
  if (iYouRatio > 1.5) return 'The speakers talked more about themselves.';
  if (iYouRatio < 0.67) return 'The speakers talked more about each other.';
  return 'A good balance between "I" and "you".';
}

function Label({ text, tip }: { text: string; tip: string }) {
  return (
    <div className="flex items-center font-medium">
      {text}
      <InfoTip label={text}>{tip}</InfoTip>
    </div>
  );
}

export default function Results({ result }: { result: AnalysisResult }) {
  const ref = useRef<HTMLElement>(null);

  // On a phone the results start below the screen, so bring them into view
  useEffect(() => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [result]);

  return (
    <section
      ref={ref}
      aria-label="Results"
      className="mt-6 scroll-my-4 rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/5 to-transparent p-4 break-words sm:p-5"
    >
      <h2 className="mb-4 text-xl font-semibold">Your results</h2>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 border-b pb-3">
            <Label
              text="Interruptions"
              tip="How many times someone cut in while another person was talking. This is the AI's estimate."
            />
            <span className="text-2xl font-bold text-primary">{result.interruptions}</span>
          </div>
          <div>
            <div className="flex items-center justify-between gap-3">
              <Label
                text="I / You ratio"
                tip={'Compares words like "I" and "my" with words like "you" and "your". Above 1 means more talk about oneself. Below 1 means more talk about the other person.'}
              />
              <span className="text-2xl font-bold text-primary">
                {result.iYouRatio === null ? 'n/a' : result.iYouRatio.toFixed(2)}
              </span>
            </div>
            <p className="mt-1">{describeFocus(result)}</p>
            <p className="text-muted-foreground">
              &ldquo;I&rdquo; words: {result.iCount} &middot; &ldquo;You&rdquo; words: {result.youCount}
            </p>
          </div>
        </div>
        <div className="space-y-4">
          <div>
            <Label text="Overall mood" tip="How the conversation felt as a whole, in one sentence." />
            <p className="mt-1 text-muted-foreground">{result.sentimentSummary}</p>
          </div>
          <div>
            <Label
              text="A better way to say it"
              tip="The AI picks one key moment and suggests a kinder or clearer way to say it."
            />
            <p className="mt-1 text-muted-foreground">{result.reframeSuggestion}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
