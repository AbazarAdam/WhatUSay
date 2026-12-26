'use client';

import { useState } from 'react';
import { Mic, Square } from 'lucide-react';
import type { Lang } from '@/lib/lang';
import { getSpeechRecognition } from '@/lib/speech';
import type { Text } from '@/lib/text';
import { useIsClient } from '@/lib/use-is-client';
import { useRecorder } from '@/lib/use-recorder';

const LANGUAGES: [Lang, string][] = [['en', 'English'], ['ar', 'العربية']];

interface RecorderProps {
  text: Text;
  lang: Lang;
  // How many people can be told apart
  speakers?: number;
  onSpeech: (speech: string, speaker: number) => void;
}

export default function Recorder({ text, lang, speakers = 1, onSpeech }: RecorderProps) {
  const isClient = useIsClient();
  const [chosen, setChosen] = useState<Lang | null>(null);
  const [speaker, setSpeaker] = useState(1);
  const { recording, error, start, stop, change } = useRecorder(onSpeech);
  const speechLang = chosen ?? lang;

  if (!isClient || !getSpeechRecognition()) return null;

  const switchTo = (n: number) => {
    setSpeaker(n);
    change({ lang: speechLang, speaker: n });
  };

  return (
    <div className="mt-4 border-t border-line pt-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => (recording ? stop() : start({ lang: speechLang, speaker }))}
          className={`button-quiet ${recording ? 'border-danger text-danger' : ''}`}
        >
          {recording ? <Square className="size-4 fill-current" /> : <Mic className="size-4" />}
          {recording ? text.stop : text.record}
        </button>
        {!recording && (
          <select
            aria-label={text.speechLanguage}
            value={speechLang}
            onChange={(e) => setChosen(e.target.value as Lang)}
            className="min-h-11 rounded-full bg-surface px-3 text-[0.95rem] text-muted hover:text-ink"
          >
            {LANGUAGES.map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </select>
        )}
      </div>

      {recording && speakers > 1 && (
        <div role="group" aria-label={text.whoIsTalking} className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted">{text.whoIsTalking}</span>
          {Array.from({ length: speakers }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={speaker === n}
              onClick={() => speaker !== n && switchTo(n)}
              className="button-quiet px-4 aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-on-brand"
            >
              {text.person(n)}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-danger">
          {text.recordingErrors[error] ?? text.recordingErrors.other}
        </p>
      )}
    </div>
  );
}
