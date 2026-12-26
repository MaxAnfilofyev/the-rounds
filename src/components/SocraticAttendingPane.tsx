import React, { useState } from 'react';
import { Compass, HelpCircle, Send } from 'lucide-react';
import type { AttendingMessage, CaseFile, GlossaryTerm } from '../types/rounds';
import { GlossaryText } from './GlossaryText';

interface SocraticAttendingPaneProps {
  caseFile: CaseFile;
  messages: AttendingMessage[];
  onAskAttending: (question: string) => void;
  onRequestNudge: () => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

export const SocraticAttendingPane: React.FC<SocraticAttendingPaneProps> = ({
  caseFile,
  messages,
  onAskAttending,
  onRequestNudge,
  onSelectTerm,
}) => {
  const [question, setQuestion] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;
    onAskAttending(trimmed);
    setQuestion('');
  };

  return (
    <aside className="folio-pane attending-pane" aria-label="Socratic Attending">
      <div className="attending-header">
        <div>
          <h2 className="attending-title">Dr. Maya Lin · Attending</h2>
          <p className="attending-subtitle">
            Socratic mentor · Anchored to your live chart
          </p>
        </div>
        <button
          type="button"
          className="btn btn--sm"
          style={{
            background: 'rgba(251, 250, 245, 0.14)',
            borderColor: 'rgba(251, 250, 245, 0.35)',
            color: '#fbfaf5',
          }}
          onClick={onRequestNudge}
        >
          <Compass size={14} aria-hidden="true" />
          <span>Nudge Me</span>
        </button>
      </div>

      <div className="attending-feed" aria-live="polite">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`attending-msg ${
              msg.sender === 'player'
                ? 'attending-msg--player'
                : msg.tag === 'refresher'
                  ? 'attending-msg--refresher'
                  : msg.tag === 'mastery'
                    ? 'attending-msg--mastery'
                    : ''
            }`}
          >
            <div className="chat-author-row">
              <span className="chat-author">
                {msg.sender === 'player' ? 'Marina' : 'Dr. Maya Lin'}
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem' }}>
                {msg.timestamp}
              </span>
            </div>

            {msg.sender === 'attending' && msg.tag && (
              <span className="attending-tag">
                {msg.tag === 'refresher'
                  ? 'Clinical Refresher'
                  : msg.tag === 'mastery'
                    ? 'Mastery Gate'
                    : msg.tag === 'guidance'
                      ? 'Bedside Teaching'
                      : 'Socratic Prompt'}
              </span>
            )}

            <div>
              <GlossaryText
                text={msg.text}
                terms={caseFile.glossary_terms}
                onSelectTerm={onSelectTerm}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="attending-footer">
        <div className="prompt-chips">
          <button
            type="button"
            className="prompt-chip"
            onClick={() => onAskAttending('What should I check next?')}
          >
            <HelpCircle size={12} aria-hidden="true" style={{ display: 'inline', marginInlineEnd: 4 }} />
            What should I check next?
          </button>
          <button
            type="button"
            className="prompt-chip"
            onClick={() => onAskAttending('Should I prescribe antibiotics or ear drops?')}
          >
            Antibiotics or drops?
          </button>
        </div>

        <form className="composer-row" onSubmit={handleSubmit}>
          <label htmlFor="attending-input" className="visually-hidden">
            Ask Dr. Maya Lin a clinical question
          </label>
          <input
            id="attending-input"
            type="text"
            className="text-input"
            placeholder="Think out loud with your Attending…"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button
            type="submit"
            className="btn btn--primary"
            disabled={!question.trim()}
            aria-label="Send question to Attending"
          >
            <Send size={15} aria-hidden="true" />
          </button>
        </form>
      </div>
    </aside>
  );
};
