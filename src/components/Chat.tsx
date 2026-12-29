import type { FormEvent, ReactNode } from 'react';
import { Mic, Send, Square } from 'lucide-react';
import type { useSpeechDictation } from '../lib/useSpeechDictation';
import { CharacterPortrait, type PortraitId } from './BotanicalVisuals';
import { ChatInput } from './ChatInput';

export function ChatRow({ player, portrait, children }: {
  player: boolean;
  portrait: PortraitId;
  children: ReactNode;
}) {
  return (
    <div className={player ? 'msg-row msg-row--player' : 'msg-row'}>
      {!player && <CharacterPortrait id={portrait} size={28} />}
      {children}
    </div>
  );
}

export function ChatComposer({
  id, recipient, placeholder, draft, setDraft, busy, dictation, pauseVoice, onSubmit, children,
}: {
  id: string;
  recipient: string;
  placeholder: string;
  draft: string;
  setDraft: (text: string) => void;
  busy: boolean;
  dictation: ReturnType<typeof useSpeechDictation>;
  pauseVoice: boolean;
  onSubmit: (event: FormEvent) => void;
  children?: ReactNode;
}) {
  return (
    <>
      <form className="composer-input-row" onSubmit={onSubmit}>
        {children}
        <label htmlFor={id} className="visually-hidden">
          Message {recipient}
        </label>
        <ChatInput
          id={id}
          className="text-input"
          placeholder={placeholder}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          disabled={busy}
        />
        <button
          type="button"
          className={`btn btn--sm mic-dictate-btn${
            dictation.isListening ? ' mic-dictate-btn--listening' : ''
          }`}
          aria-label={
            dictation.isListening
              ? 'Stop voice dictation'
              : 'Dictate message with microphone'
          }
          aria-pressed={dictation.isListening}
          title={
            dictation.isListening
              ? 'Stop dictation'
              : dictation.isSupported
                ? 'Dictate into message box (edit before sending)'
                : 'Voice dictation not supported in this browser'
          }
          disabled={busy}
          onClick={() => {
            if (dictation.isListening) {
              dictation.stop();
            } else {
              if (pauseVoice) window.dispatchEvent(new Event('rounds:listen'));
              dictation.start(draft, (nextText) => setDraft(nextText));
            }
          }}
        >
          {dictation.isListening ? (
            <Square size={12} fill="currentColor" aria-hidden="true" />
          ) : (
            <Mic size={15} aria-hidden="true" />
          )}
        </button>
        <button
          type="submit"
          className="btn btn--sm btn--primary"
          disabled={busy || !draft.trim()}
        >
          <Send size={13} aria-hidden="true" />
          <span>Send</span>
        </button>
      </form>

      {dictation.isListening && (
        <div className="dictation-status-line" role="status" aria-live="polite">
          Listening… speak naturally, then edit or tap Send.
        </div>
      )}
      {!dictation.isListening && dictation.error && (
        <div className="dictation-error-line" role="alert">
          {dictation.error}
        </div>
      )}
    </>
  );
}
