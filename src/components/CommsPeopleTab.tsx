import React, { useState } from 'react';
import { FileText, Lock, MessageSquare, Pin, Send, Smartphone } from 'lucide-react';
import type { CaseContact, CaseFile, ChatMessage, GlossaryTerm } from '../types/rounds';
import { GlossaryText } from './GlossaryText';

interface CommsPeopleTabProps {
  caseFile: CaseFile;
  activeContactId: string;
  onSelectContact: (contactId: string) => void;
  threads: Record<string, ChatMessage[]>;
  pinnedClues: string[];
  isPaging: boolean;
  onSendMessage: (contact: CaseContact, text: string) => void;
  onPinClue: (clue: string) => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

export const CommsPeopleTab: React.FC<CommsPeopleTabProps> = ({
  caseFile,
  activeContactId,
  onSelectContact,
  threads,
  pinnedClues,
  isPaging,
  onSendMessage,
  onPinClue,
  onSelectTerm,
}) => {
  const [draft, setDraft] = useState('');

  const activeContact =
    caseFile.contacts.find((c) => c.id === activeContactId) ?? caseFile.contacts[0];
  const messages = threads[activeContact.id] ?? [];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || activeContact.availability === 'notes_only' || isPaging) return;
    onSendMessage(activeContact, trimmed);
    setDraft('');
  };

  const renderAvailabilityIcon = (availability: CaseContact['availability']) => {
    switch (availability) {
      case 'in_person':
        return <MessageSquare size={12} aria-hidden="true" />;
      case 'text_page':
        return <Smartphone size={12} aria-hidden="true" />;
      case 'notes_only':
        return <FileText size={12} aria-hidden="true" />;
    }
  };

  return (
    <div>
      <p className="section-kicker">Multi-Contact Clinical Communications</p>
      <p className="section-lead">
        Speak live with Leo and his mother, page the clinic pharmacist asynchronously, or read the off-shift triage nurse&apos;s static handoff note. Pin key clues directly to your SOAP Note.
      </p>

      <div className="comms-layout">
        {/* Left Contact Roster */}
        <div className="contact-roster" role="group" aria-label="Case contacts">
          {caseFile.contacts.map((contact) => {
            const isSelected = contact.id === activeContact.id;
            const count = (threads[contact.id] ?? []).filter(
              (m) => m.sender === 'player',
            ).length;
            return (
              <button
                key={contact.id}
                type="button"
                className="contact-card-btn"
                aria-pressed={isSelected}
                onClick={() => onSelectContact(contact.id)}
              >
                <span className="contact-name">{contact.name}</span>
                <span className="contact-role">{contact.role}</span>
                <span
                  className={`availability-pill availability-pill--${contact.availability}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                >
                  {renderAvailabilityIcon(contact.availability)}
                  <span>{contact.availability_label}</span>
                </span>
                {count > 0 && (
                  <span style={{ fontSize: '0.72rem', color: 'var(--ink-subtle)' }}>
                    {count} {count === 1 ? 'exchange' : 'exchanges'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right Conversation / Static Handoff Panel */}
        <div className="comms-thread-panel">
          <div className="comms-thread-header">
            <div>
              <h2
                className="section-heading"
                style={{ margin: 0, fontSize: '1.08rem' }}
              >
                {activeContact.name}
              </h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                {activeContact.role}
              </span>
            </div>
            <span
              className={`availability-pill availability-pill--${activeContact.availability}`}
            >
              {activeContact.availability_label}
            </span>
          </div>

          {activeContact.availability === 'notes_only' ? (
            <>
              <div className="static-note-sheet">
                <p className="section-kicker" style={{ margin: 0 }}>
                  Static Handoff Note · {activeContact.note_timestamp ?? 'Off Shift'}
                </p>
                <p className="static-note-body">
                  <GlossaryText
                    text={activeContact.static_note ?? ''}
                    terms={caseFile.glossary_terms}
                    onSelectTerm={onSelectTerm}
                  />
                </p>
                <div className="chat-clue-footer">
                  <span style={{ fontSize: '0.78rem', color: 'var(--ochre)', fontWeight: 600 }}>
                    Notice what&apos;s missing: laterality, vitals, and home medications.
                  </span>
                  <button
                    type="button"
                    className="btn btn--sm"
                    onClick={() =>
                      onPinClue(
                        'Triage RN note (off-shift): Walk-in after cold & poor sleep; thermometer failed so intake vitals blank; side & home meds unrecorded.',
                      )
                    }
                    disabled={pinnedClues.some((c) => c.startsWith('Triage RN note'))}
                  >
                    <Pin size={13} aria-hidden="true" />
                    <span>
                      {pinnedClues.some((c) => c.startsWith('Triage RN note'))
                        ? 'Pinned to SOAP (S)'
                        : 'Pin to SOAP (S)'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="locked-composer-notice">
                <Lock size={15} aria-hidden="true" />
                <span>
                  <strong>{activeContact.name}</strong> is off shift and cannot be questioned live. Verify missing details directly with Leo or Elena.
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="comms-messages" aria-live="polite">
                {messages.map((msg) => {
                  const isPinned = msg.clueTag
                    ? pinnedClues.includes(msg.clueTag)
                    : false;
                  return (
                    <div
                      key={msg.id}
                      className={`chat-bubble ${
                        msg.sender === 'player'
                          ? 'chat-bubble--player'
                          : msg.sender === 'system'
                            ? 'chat-bubble--system'
                            : ''
                      }`}
                    >
                      <div className="chat-author-row">
                        <span className="chat-author">{msg.authorName}</span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                          {msg.timestamp}
                        </span>
                      </div>
                      <div>
                        <GlossaryText
                          text={msg.text}
                          terms={caseFile.glossary_terms}
                          onSelectTerm={onSelectTerm}
                        />
                      </div>

                      {msg.clueTag && (
                        <div className="chat-clue-footer">
                          <span style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                            Clue: <strong>{msg.clueTag}</strong>
                          </span>
                          <button
                            type="button"
                            className="btn btn--sm"
                            onClick={() => onPinClue(msg.clueTag!)}
                            disabled={isPinned}
                          >
                            <Pin size={13} aria-hidden="true" />
                            <span>{isPinned ? 'Pinned to S' : 'Pin to SOAP (S)'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                {isPaging && activeContact.availability === 'text_page' && (
                  <div className="chat-bubble chat-bubble--system">
                    Paging {activeContact.name}… awaiting async reply (+
                    {activeContact.page_cost_minutes ?? 2} simulated min)
                  </div>
                )}
              </div>

              <div className="comms-composer">
                {activeContact.suggested_prompts &&
                  activeContact.suggested_prompts.length > 0 && (
                    <div className="prompt-chips">
                      {activeContact.suggested_prompts.map((prompt) => (
                        <button
                          key={prompt.id}
                          type="button"
                          className="prompt-chip"
                          disabled={isPaging}
                          onClick={() => onSendMessage(activeContact, prompt.question)}
                        >
                          {prompt.label}
                        </button>
                      ))}
                    </div>
                  )}

                <form className="composer-row" onSubmit={handleSubmit}>
                  <label htmlFor="comms-input" className="visually-hidden">
                    Message {activeContact.name}
                  </label>
                  <input
                    id="comms-input"
                    type="text"
                    className="text-input"
                    placeholder={
                      activeContact.availability === 'text_page'
                        ? `Send brief page to ${activeContact.name} (${activeContact.page_cost_minutes ?? 2} sim min)…`
                        : `Ask ${activeContact.name} anything…`
                    }
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    disabled={isPaging}
                  />
                  <button
                    type="submit"
                    className="btn btn--primary"
                    disabled={isPaging || !draft.trim()}
                  >
                    <Send size={15} aria-hidden="true" />
                    <span>
                      {activeContact.availability === 'text_page' ? 'Page' : 'Ask'}
                    </span>
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
