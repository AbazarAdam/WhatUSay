'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Mic, MicOff } from 'lucide-react';

interface RecordButtonProps {
  onTranscript: (text: string) => void;
  isRecording: boolean;
  setIsRecording: (recording: boolean) => void;
}

export default function RecordButton({
  onTranscript,
  isRecording,
  setIsRecording,
}: RecordButtonProps) {
  const [recognition, setRecognition] = useState<any>(null);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    // Check browser support
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
      return;
    }

    const recognitionInstance = new SpeechRecognition();
    recognitionInstance.continuous = true;
    recognitionInstance.interimResults = true;
    recognitionInstance.lang = 'en-US';

    recognitionInstance.onresult = (event: any) => {
      let interim = '';
      let final = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += transcript + ' ';
        else interim += transcript;
      }
      // Update with final results only (or combine if you prefer)
      if (final) {
        onTranscript(final);
        // Optionally clear interim after final
      }
    };

    recognitionInstance.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      setIsRecording(false);
    };

    recognitionInstance.onend = () => {
      setIsRecording(false);
    };

    setRecognition(recognitionInstance);
  }, [onTranscript, setIsRecording]);

  const toggleRecording = () => {
    if (!recognition) return;
    if (isRecording) {
      recognition.stop();
    } else {
      try {
        recognition.start();
      } catch (err) {
        console.error('Could not start recording', err);
      }
    }
    setIsRecording(!isRecording);
  };

  if (!supported) {
    return (
      <Button
        variant="outline"
        disabled
        title="Web Speech API not supported in this browser"
      >
        <MicOff className="mr-2 h-4 w-4" /> Record
      </Button>
    );
  }

  return (
    <Button
      variant={isRecording ? 'destructive' : 'default'}
      onClick={toggleRecording}
      className="gap-2"
      title={
        !supported
          ? 'Web Speech API not supported'
          : isRecording
            ? 'Stop recording'
            : 'Start recording (microphone required)'
      }
    >
      {isRecording ? (
        <MicOff className="h-4 w-4 pulse-animation" />
      ) : (
        <Mic className="h-4 w-4" />
      )}
      {isRecording ? 'Stop Recording' : 'Record'}
    </Button>
  );
}
