'use client';

import { useState } from 'react';
import Composer from '@/app/components/Composer';
import CopyButton from '@/app/components/CopyButton';
import Recorder from '@/app/components/Recorder';
import ResultArea from '@/app/components/ResultArea';
import type { Lang } from '@/lib/lang';
import { GOALS, MESSAGE_LIMIT, type Goal, type MessageResult, type Verdict } from '@/lib/message';
import { post, type RequestError } from '@/lib/request';
import { TEXT, type Text } from '@/lib/text';

const VERDICT_COLOR: Record<Verdict, string> = {
  send: 'text-brand',
  reread: 'text-caution',
  wait: 'text-danger',
};

export default function MessageCheck({ lang }: { lang: Lang }) {
  const text = TEXT[lang];
  const [value, setValue] = useState('');
  const [goal, setGoal] = useState<Goal>('clear');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<RequestError | null>(null);
  const [result, setResult] = useState<MessageResult | null>(null);

  const reset = (next: string) => {
    setValue(next);
    setResult(null);
    setError(null);
  };

  const check = async () => {
    if (busy) return;
    setResult(null);
    if (!value.trim()) return setError('empty');
    setError(null);
    setBusy(true);
    const answer = await post<MessageResult>('/api/message', { text: value.slice(0, MESSAGE_LIMIT), goal, lang });
    if ('data' in answer) setResult(answer.data);
    else setError(answer.error);
    setBusy(false);
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-10">
      <Composer
        id="message-text"
        text={text}
        label={text.message.label}
        placeholder={text.message.placeholder}
        value={value}
        limit={MESSAGE_LIMIT}
        busy={busy}
        onChange={setValue}
        onExample={() => reset(text.message.example)}
        onClear={() => reset('')}
        onSubmit={check}
      >
        <fieldset className="mt-4">
          <legend className="mb-2 text-sm text-muted">{text.message.goalLabel}</legend>
          <div className="flex flex-wrap gap-1.5">
            {GOALS.map((name) => (
              <label key={name} className="relative">
                <input
                  type="radio"
                  name="goal"
                  value={name}
                  checked={goal === name}
                  onChange={() => setGoal(name)}
                  className="peer absolute inset-0 cursor-pointer appearance-none rounded-full"
                />
                <span className="pointer-events-none relative inline-flex min-h-11 items-center rounded-full border border-line px-3 text-[0.95rem] transition-colors peer-checked:border-brand peer-checked:bg-brand peer-checked:text-on-brand">
                  {text.message.goals[name]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" disabled={busy} className="button-main mt-5 w-full">
          {text.message.submit}
        </button>
        <Recorder
          text={text}
          lang={lang}
          onSpeech={(speech) => setValue((old) => `${old.trimEnd()} ${speech}`.trimStart())}
        />
      </Composer>

      <ResultArea text={text} busy={busy} error={error} preview={<Preview text={text} />}>
        {result && <Result result={result} text={text} onUse={() => reset(result.rewrite)} />}
      </ResultArea>
    </div>
  );
}

function Preview({ text }: { text: Text }) {
  return (
    <div className="space-y-3 lg:pt-6">
      <p className="text-sm text-muted">{text.forExample}</p>
      <p className="bubble max-w-[85%] rounded-es-md bg-sunken text-muted">{text.message.before}</p>
      <p className="bubble ms-auto max-w-[85%] rounded-ee-md bg-brand text-on-brand">{text.message.after}</p>
    </div>
  );
}

interface ResultProps {
  result: MessageResult;
  text: Text;
  onUse: () => void;
}

function Result({ result, text, onUse }: ResultProps) {
  const list = (items: string[]) => items.map((item) => `\u2068${item}\u2069`).join(', ');

  return (
    <div className="space-y-7">
      <div>
        {result.kind && <p dir="auto" className="text-sm text-muted">{result.kind}</p>}
        <h2 className={`text-2xl font-semibold ${VERDICT_COLOR[result.verdict]}`}>
          {text.message.verdicts[result.verdict]}
        </h2>
        <p className="mt-1 text-lg">
          <span className="text-muted">{text.message.soundsLike}:</span> <bdi>{result.tone}</bdi>
        </p>
      </div>

      {result.notes.length > 0 && (
        <div>
          <h3 className="font-semibold">{text.message.notes}</h3>
          <ul className="mt-2 list-disc space-y-1.5 ps-5 marker:text-muted">
            {result.notes.map((note) => (
              <li key={note} dir="auto">
                {note}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h3 className="font-semibold">{text.message.better}</h3>
        <p dir="auto" className="bubble mt-3 rounded-ee-md bg-brand text-on-brand">
          {result.rewrite}
        </p>
        {result.missing.length > 0 && (
          <p className="mt-3 text-sm text-caution">{text.message.missing(list(result.missing))}</p>
        )}
        {result.added.length > 0 && (
          <p className="mt-3 text-sm text-caution">{text.message.added(list(result.added))}</p>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <CopyButton value={result.rewrite} text={text} />
          <button type="button" onClick={onUse} className="button-quiet">
            {text.message.use}
          </button>
        </div>
      </div>
    </div>
  );
}
