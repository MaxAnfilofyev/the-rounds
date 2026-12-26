import React, { useEffect, useRef } from 'react';
import { Mic, Square } from 'lucide-react';
import { useSpeechDictation } from '../lib/useSpeechDictation';

interface DictationMicButtonProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  ariaLabel?: string;
  compact?: boolean;
}

/**
 * Reusable icon-only microphone button for browser speech-to-text dictation.
 * Appends live transcripts into the linked input so the user can edit before submitting.
 */
export const DictationMicButton: React.FC<DictationMicButtonProps> = ({
  value,
  onChange,
  disabled = false,
  ariaLabel = 'Dictate with microphone',
  compact = false,
}) => {
  const dictation = useSpeechDictation();
  const prevValueRef = useRef(value);

  useEffect(() => {
    if (dictation.isListening && prevValueRef.current.trim() !== '' && value === '') {
      dictation.stop();
    }
    prevValueRef.current = value;
  }, [value, dictation.isListening, dictation.stop]);

  const title = dictation.isListening
    ? 'Listening… tap to stop'
    : dictation.error
      ? dictation.error
      : dictation.isSupported
        ? 'Dictate into this field (edit before submitting)'
        : 'Voice dictation not supported in this browser';

  const handleClick = () => {
    if (dictation.isListening) {
      dictation.stop();
    } else {
      dictation.start(value, onChange);
    }
  };

  return (
    <button
      type="button"
      className={`btn btn--sm mic-dictate-btn${compact ? ' mic-dictate-btn--compact' : ''}${
        dictation.isListening ? ' mic-dictate-btn--listening' : ''
      }`}
      aria-label={dictation.isListening ? 'Stop voice dictation' : ariaLabel}
      aria-pressed={dictation.isListening}
      title={title}
      disabled={disabled}
      onClick={handleClick}
    >
      {dictation.isListening ? (
        <Square size={compact ? 10 : 12} fill="currentColor" aria-hidden="true" />
      ) : (
        <Mic size={compact ? 13 : 15} aria-hidden="true" />
      )}
    </button>
  );
};
