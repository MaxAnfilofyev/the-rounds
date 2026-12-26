import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export interface SpeechDictationController {
  isSupported: boolean;
  isListening: boolean;
  error: string | null;
  start: (baseText: string, onTranscript: (nextText: string) => void) => void;
  stop: () => void;
  clearError: () => void;
}

/**
 * Lightweight browser speech-to-text hook (Web Speech API).
 * Streams live transcripts into the composer input so Marina can edit before sending.
 */
export function useSpeechDictation(): SpeechDictationController {
  const ctor = getSpeechRecognitionCtor();
  const isSupported = ctor !== null;
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const stop = useCallback(() => {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.abort();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
  }, []);

  const start = useCallback(
    (baseText: string, onTranscript: (nextText: string) => void) => {
      const RecognitionCtor = getSpeechRecognitionCtor();
      if (!RecognitionCtor) {
        setError(
          'Voice dictation is not supported in this browser. Try Chrome, Safari, or Edge, or type your message.',
        );
        return;
      }

      if (recognitionRef.current) {
        const prev = recognitionRef.current;
        recognitionRef.current = null;
        prev.onresult = null;
        prev.onerror = null;
        prev.onend = null;
        try {
          prev.abort();
        } catch {
          // Ignore
        }
      }

      setError(null);
      const trimmedBase = baseText.trim();
      const rec = new RecognitionCtor();
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.continuous = true;

      rec.onresult = (event) => {
        if (recognitionRef.current !== rec) return;
        let finalText = '';
        let interimText = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const chunk = result[0]?.transcript ?? '';
          if (result.isFinal) {
            finalText += chunk;
          } else {
            interimText += chunk;
          }
        }
        const combined = `${finalText}${interimText}`.trim();
        if (!combined) return;
        onTranscript(trimmedBase ? `${trimmedBase} ${combined}` : combined);
      };

      rec.onerror = (event) => {
        const code = event.error;
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setError('Microphone permission denied. Allow mic access in your browser settings to dictate.');
        } else if (code === 'no-speech') {
          setError('No speech heard — tap the mic and speak clearly.');
        } else if (code === 'audio-capture') {
          setError('No microphone detected on this device.');
        } else if (code !== 'aborted') {
          setError('Voice dictation paused. You can edit what was captured or try again.');
        }
        setIsListening(false);
        recognitionRef.current = null;
      };

      rec.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      try {
        recognitionRef.current = rec;
        rec.start();
        setIsListening(true);
      } catch {
        recognitionRef.current = null;
        setIsListening(false);
        setError('Could not start microphone dictation. Please try again.');
      }
    },
    [],
  );

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  return { isSupported, isListening, error, start, stop, clearError };
}
