import { useEffect, useRef, useState } from 'react';
import type { Lang } from './lang';
import { getSpeechRecognition, type SpeechRecognizer } from './speech';

const LOCALE: Record<Lang, string> = { en: 'en-US', ar: 'ar-SA' };

interface Session {
  lang: Lang;
  speaker: number;
}

// Records speech and reports each finished sentence with the speaker who said it
export function useRecorder(onSpeech: (text: string, speaker: number) => void) {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState('');
  const current = useRef<SpeechRecognizer | null>(null);
  const next = useRef<Session | null>(null);

  // Release the microphone if the page goes away while recording
  useEffect(() => () => {
    next.current = null;
    current.current?.abort();
  }, []);

  function start({ lang, speaker }: Session) {
    const Recognition = getSpeechRecognition();
    if (!Recognition) return;

    const recognizer = new Recognition();
    recognizer.continuous = true;
    recognizer.interimResults = false;
    recognizer.lang = LOCALE[lang];

    recognizer.onresult = (event) => {
      let speech = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) speech += `${event.results[i][0].transcript} `;
      }
      if (speech.trim()) onSpeech(speech.trim(), speaker);
    };
    recognizer.onerror = (event) => {
      if (event.error === 'aborted') return;
      next.current = null;
      setError(event.error);
    };
    // Fires after stop, after an error, and when the browser ends by itself
    recognizer.onend = () => {
      current.current = null;
      const session = next.current;
      next.current = null;
      if (session) start(session);
      else setRecording(false);
    };

    try {
      recognizer.start();
      current.current = recognizer;
      setError('');
      setRecording(true);
    } catch (reason) {
      console.error('Could not start recording', reason);
      setRecording(false);
      setError('other');
    }
  }

  function stop() {
    next.current = null;
    current.current?.stop();
  }

  // Finish the last speaker's sentence before listening to the next one
  function change(session: Session) {
    next.current = session;
    current.current?.stop();
  }

  return { recording, error, start, stop, change };
}
