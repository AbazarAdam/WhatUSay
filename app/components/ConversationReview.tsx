'use client';

import { useState } from 'react';
import Composer from '@/app/components/Composer';
import ConversationResults, { ShareBar } from '@/app/components/ConversationResults';
import Recorder from '@/app/components/Recorder';
import ResultArea from '@/app/components/ResultArea';
import { CONVERSATION_LIMIT, type ConversationResult } from '@/lib/conversation';
import type { Lang } from '@/lib/lang';
import { post, type RequestError } from '@/lib/request';
import { TEXT } from '@/lib/text';
import { appendSpeech } from '@/lib/transcript';

const BOX_ID = 'conversation-text';

export default function ConversationReview({ lang }: { lang: Lang }) {
  const text = TEXT[lang];
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<RequestError | null>(null);
  const [result, setResult] = useState<ConversationResult | null>(null);

  const reset = (next: string) => {
    setValue(next);
    setResult(null);
    setError(null);
  };

  // Puts the guessed names in the text box, where they can be corrected
  const showLabels = (labelled: string) => {
    setValue(labelled);
    const box = document.getElementById(BOX_ID);
    box?.focus({ preventScroll: true });
    box?.scrollIntoView({ block: 'center' });
  };

  const review = async () => {
    if (busy) return;
    setResult(null);
    if (!value.trim()) return setError('empty');
    setError(null);
    setBusy(true);
    const answer = await post<ConversationResult>('/api/conversation', { text: value.slice(0, CONVERSATION_LIMIT), lang });
    if ('data' in answer) setResult(answer.data);
    else setError(answer.error);
    setBusy(false);
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-10">
      <Composer
        id={BOX_ID}
        text={text}
        label={text.conversation.label}
        placeholder={text.conversation.placeholder}
        value={value}
        limit={CONVERSATION_LIMIT}
        busy={busy}
        onChange={setValue}
        onExample={() => reset(text.conversation.example)}
        onClear={() => reset('')}
        onSubmit={review}
      >
        <button type="submit" disabled={busy} className="button-main mt-5 w-full">
          {text.conversation.submit}
        </button>
        <Recorder
          text={text}
          lang={lang}
          speakers={2}
          onSpeech={(speech, speaker) => setValue((old) => appendSpeech(old, text.person(speaker), speech))}
        />
      </Composer>

      <ResultArea
        text={text}
        busy={busy}
        error={error}
        preview={
          <div className="space-y-3 lg:pt-6">
            <p className="text-sm text-muted">{text.forExample}</p>
            <p className="font-semibold">{text.conversation.talked}</p>
            <ShareBar people={text.conversation.sample.map((name, i) => ({ name, share: [64, 36][i] }))} />
          </div>
        }
      >
        {result && <ConversationResults result={result} text={text} onShowLabels={showLabels} />}
      </ResultArea>
    </div>
  );
}
