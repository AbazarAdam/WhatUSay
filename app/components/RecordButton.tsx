'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { getSpeechRecognition, type SpeechRecognizer } from '@/lib/speech';
import { Mic, MicOff } from 'lucide-react';

interface RecordButtonProps {
  onTranscript: (text: string) => void;
  supported: boolean;
}

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Microphone access is blocked. Allow it in your browser settings.',
  'audio-capture': 'No microphone was found.',
  'no-speech': 'No speech was heard. Please try again.',
  network: 'The browser could not reach its speech service.',
};

export default function RecordButton({ onTranscript, supported }: RecordButtonProps) {
  const [isRecording, setIsRecording] = useState(false);
  // One recognizer per recording, kept in a ref so Stop always reaches it
  const recognizerRef = useRef<SpeechRecognizer | null>(null);

  // Release the microphone if the component goes away mid-recording
  useEffect(() => () => recognizerRef.current?.abort(), []);

  const start = () => {
    const Recognition = getSpeechRecognition();
    if (!Recognition) return;

    const recognizer = new Recognition();
    recognizer.continuous = true;
    recognizer.interimResults = false;
    recognizer.lang = 'en-US';

    recognizer.onresult = (event) => {
      let transcript = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) transcript += event.results[i][0].transcript + ' ';
      }
      if (transcript.trim()) onTranscript(transcript.trim());
    };

    recognizer.onerror = (event) => {
      if (event.error === 'aborted') return;
      toast.error('Recording stopped', {
        description: ERROR_MESSAGES[event.error] ?? 'Something went wrong. Please try again.',
      });
    };

    // Fires after stop, after an error, and when the browser ends by itself
    recognizer.onend = () => {
      recognizerRef.current = null;
      setIsRecording(false);
    };

    try {
      recognizer.start();
      recognizerRef.current = recognizer;
      setIsRecording(true);
    } catch (err) {
      console.error('Could not start recording', err);
      toast.error('Could not start recording');
    }
  };

  return (
    <Button
      variant={isRecording ? 'destructive' : 'outline'}
      size="lg"
      disabled={!supported}
      onClick={isRecording ? () => recognizerRef.current?.stop() : start}
      className="h-11 w-full gap-2 px-5 sm:w-auto"
    >
      {isRecording || !supported ? (
        <MicOff className={isRecording ? 'h-4 w-4 pulse-animation' : 'h-4 w-4'} />
      ) : (
        <Mic className="h-4 w-4" />
      )}
      {isRecording ? 'Stop recording' : 'Record'}
    </Button>
  );
}
