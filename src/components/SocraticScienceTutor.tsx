import React, { useEffect, useRef, useState } from 'react';
import { Atom, FlaskConical, Layers, Microscope, Send, Sparkles } from 'lucide-react';
import type {
  ConceptDepth,
  ConceptDomain,
  GlossaryTerm,
} from '../types/rounds';
import type { ScaffoldingProfile } from '../lib/scaffolding';
import {
  buildConceptStarterMessage,
  CASE_1_SCIENCE_PROMPTS,
  generateScienceTutorReply,
  type ScienceTutorMessage,
} from '../lib/scienceTutorEngine';
import { CharacterPortrait } from './BotanicalVisuals';
import { DictationMicButton } from './DictationMicButton';
import { GlossaryText } from './GlossaryText';

interface SocraticScienceTutorProps {
  terms: GlossaryTerm[];
  scaffolding: ScaffoldingProfile;
  focusConceptId?: string | null;
  onSelectTerm: (term: GlossaryTerm) => void;
  onRecordScienceConcepts: (conceptIds: string[], depth: ConceptDepth) => void;
}

const DOMAIN_FILTERS: { id: 'all' | ConceptDomain; label: string; icon: React.ReactNode }[] = [
  { id: 'all', label: 'All Lenses', icon: <Sparkles size={12} aria-hidden="true" /> },
  { id: 'physics', label: 'Physics', icon: <Atom size={12} aria-hidden="true" /> },
  { id: 'biology', label: 'Biology', icon: <Microscope size={12} aria-hidden="true" /> },
  { id: 'chemistry', label: 'Chemistry', icon: <FlaskConical size={12} aria-hidden="true" /> },
  { id: 'anatomy', label: 'Anatomy', icon: <Layers size={12} aria-hidden="true" /> },
];

export const SocraticScienceTutor: React.FC<SocraticScienceTutorProps> = ({
  terms,
  scaffolding,
  focusConceptId,
  onSelectTerm,
  onRecordScienceConcepts,
}) => {
  const [messages, setMessages] = useState<ScienceTutorMessage[]>(() => [
    buildConceptStarterMessage(focusConceptId ?? undefined),
  ]);
  const [activeDomain, setActiveDomain] = useState<'all' | ConceptDomain>('all');
  const [draft, setDraft] = useState('');
  const [latestDepthBadge, setLatestDepthBadge] = useState<
    'Intuition' | 'Mechanism' | 'First Principles'
  >('Intuition');
  const logRef = useRef<HTMLDivElement | null>(null);

  // When launched for a specific Science Root from Rounds Map, seed a focused Socratic opener
  useEffect(() => {
    if (!focusConceptId) return;
    const starter = buildConceptStarterMessage(focusConceptId);
    setMessages([starter]);
    setLatestDepthBadge('Intuition');
    if (starter.domain) {
      setActiveDomain(starter.domain);
    }
  }, [focusConceptId]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages]);

  const sendScienceMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const playerTurnCount = messages.filter((m) => m.sender === 'player').length + 1;
    const reply = generateScienceTutorReply(trimmed, playerTurnCount);

    setMessages((prev) => [
      ...prev,
      {
        id: `sci-p-${Date.now()}`,
        sender: 'player',
        text: trimmed,
      },
      {
        id: `sci-t-${Date.now() + 1}`,
        sender: 'tutor',
        text: reply.text,
        domain: reply.domain,
        depthBadge: reply.depthBadge,
        followUpQuestion: reply.followUpQuestion,
      },
    ]);
    setLatestDepthBadge(reply.depthBadge);
    onRecordScienceConcepts(reply.conceptIds, reply.recommendedDepth);
    setDraft('');
  };

  // Respect the player's Guidance Level (Adaptive / Guided / Independent)
  const promptCap =
    scaffolding.possibilitiesMode === 'freeform'
      ? 0
      : scaffolding.possibilitiesMode === 'fading'
        ? 2
        : 4;

  const filteredPrompts = CASE_1_SCIENCE_PROMPTS.filter(
    (p) => activeDomain === 'all' || p.domain === activeDomain,
  ).slice(0, promptCap);

  return (
    <div className="science-tutor-shell" aria-label="Socratic Science Tutor conversation">
      {/* Header with Dr. Noor portrait & Depth Layer Pill */}
      <header className="science-tutor-header">
        <div className="science-tutor-identity">
          <CharacterPortrait id="science_noor" size={40} />
          <div>
            <strong className="science-tutor-name">
              Dr. Noor Al-Mansoor, PhD
            </strong>
            <div className="science-tutor-sub">
              Socratic Science Mentor · Physics, Biology, Chemistry &amp; Anatomy · No Time Cost
            </div>
          </div>
        </div>
        <span className="meta-chip meta-chip--jade">
          Depth: {latestDepthBadge}
        </span>
      </header>

      {/* Discipline Filter Pills */}
      <div className="science-domain-bar" role="group" aria-label="Filter science curiosity prompts by discipline">
        {DOMAIN_FILTERS.map((d) => (
          <button
            key={d.id}
            type="button"
            className={`science-domain-pill ${
              activeDomain === d.id ? 'science-domain-pill--active' : ''
            }`}
            aria-pressed={activeDomain === d.id}
            onClick={() => setActiveDomain(d.id)}
          >
            {d.icon}
            <span>{d.label}</span>
          </button>
        ))}
      </div>

      {/* Dialogue Thread */}
      <div className="science-tutor-thread" ref={logRef} aria-live="polite">
        {messages.map((msg) => (
          <article
            key={msg.id}
            className={`science-msg ${
              msg.sender === 'player' ? 'science-msg--player' : 'science-msg--tutor'
            }`}
          >
            <div className="science-msg-meta">
              <strong>{msg.sender === 'player' ? 'You' : 'Dr. Noor'}</strong>
              {msg.depthBadge && msg.sender === 'tutor' && (
                <span className="science-msg-badge">
                  {msg.domain ? `${msg.domain} · ` : ''}
                  {msg.depthBadge}
                </span>
              )}
            </div>
            <p className="science-msg-text">
              <GlossaryText text={msg.text} terms={terms} onSelectTerm={onSelectTerm} />
            </p>
            {msg.followUpQuestion && (
              <p className="science-msg-followup">
                <strong>Next question:</strong>{' '}
                <GlossaryText
                  text={msg.followUpQuestion}
                  terms={terms}
                  onSelectTerm={onSelectTerm}
                />
              </p>
            )}
          </article>
        ))}
      </div>

      {/* Adaptive Curiosity Prompt Chips */}
      {filteredPrompts.length > 0 && (
        <div className="science-prompts-row" aria-label="Curiosity starter questions">
          {filteredPrompts.map((prompt) => (
            <button
              key={prompt.id}
              type="button"
              className="science-prompt-chip"
              onClick={() => sendScienceMessage(prompt.question)}
            >
              {prompt.label}
            </button>
          ))}
        </div>
      )}

      {/* Free-Form Socratic Input */}
      <form
        className="science-composer"
        onSubmit={(e) => {
          e.preventDefault();
          sendScienceMessage(draft);
        }}
      >
        <label htmlFor="science-tutor-input" className="visually-hidden">
          Ask Dr. Noor a science question or share your intuition
        </label>
        <div className="input-with-mic" style={{ flex: '1 1 0' }}>
          <input
            id="science-tutor-input"
            type="text"
            className="composer-input"
            placeholder="Ask 'Why does…?' or share your own explanation…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
          <DictationMicButton
            value={draft}
            onChange={setDraft}
            ariaLabel="Dictate science question"
            compact
          />
        </div>
        <button type="submit" className="btn btn--primary btn--sm" disabled={!draft.trim()}>
          <Send size={13} aria-hidden="true" />
          <span>Ask</span>
        </button>
      </form>
    </div>
  );
};
