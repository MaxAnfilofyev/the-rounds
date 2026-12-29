import { ChatComposer, ChatRow } from './Chat';
import {scienceFor,tutorContext} from '../lib/caseScience';
import type {CaseFile} from '../types/rounds';
import React, { useEffect, useRef, useState } from 'react';
import { Atom, FlaskConical, Layers, Microscope, Sparkles } from 'lucide-react';
import type {
  ConceptDepth,
  ConceptDomain,
  GlossaryTerm,
} from '../types/rounds';
import type { ScaffoldingProfile } from '../lib/scaffolding';
import { requestAiScienceTutorReply } from '../lib/aiChatClient';
import { auth } from '../lib/firebase';
import {
  buildConceptStarterMessage,
  CASE_1_SCIENCE_PROMPTS,
  generateScienceTutorReply,
  type ScienceTutorMessage,
} from '../lib/scienceTutorEngine';

import { useSpeechDictation } from '../lib/useSpeechDictation';
import { GlossaryText } from './GlossaryText';

interface DynamicPromptChip {
  id: string;
  label: string;
  question: string;
  domain: ConceptDomain;
}

interface SocraticScienceTutorProps {
  terms: GlossaryTerm[];
  scaffolding: ScaffoldingProfile;
  focusConceptId?: string | null;
  caseFile: CaseFile;
  onSelectTerm: (term: GlossaryTerm) => void;
  onShowScience?: (topic?: number) => void;
  onRecordScienceConcepts: (conceptIds: string[], depth: ConceptDepth) => void;
}

const DOMAIN_FILTERS: { id: 'all' | ConceptDomain; label: string; icon: React.ReactNode }[] = [
  { id: 'all', label: 'All subjects', icon: <Sparkles size={12} aria-hidden="true" /> },
  { id: 'physics', label: 'Physics', icon: <Atom size={12} aria-hidden="true" /> },
  { id: 'biology', label: 'Biology', icon: <Microscope size={12} aria-hidden="true" /> },
  { id: 'chemistry', label: 'Chemistry', icon: <FlaskConical size={12} aria-hidden="true" /> },
  { id: 'anatomy', label: 'Anatomy', icon: <Layers size={12} aria-hidden="true" /> },
];

export const SocraticScienceTutor: React.FC<SocraticScienceTutorProps> = ({
  terms,
  scaffolding,
  focusConceptId: requestedFocus,
  caseFile,
  onSelectTerm,
  onShowScience,
  onRecordScienceConcepts,
}) => {
  const lesson=scienceFor(caseFile);
  const caseContext=tutorContext(caseFile);
  const focusConceptId=lesson?null:requestedFocus;
  const buildInitialScienceMessage = (): ScienceTutorMessage => {
    if(lesson) return {
      id:'welcome-'+caseFile.case_id,sender:'tutor',domain:lesson.prompts[0].domain,
      text: 'Let’s explore what '+caseFile.patient.name.split(' ')[0]+' is experiencing.',
      followUpQuestion:lesson.prompts[0].question
    };
    return buildConceptStarterMessage(focusConceptId ?? undefined);
  };

  const [messages, setMessages] = useState<ScienceTutorMessage[]>(() => [
    buildInitialScienceMessage(),
  ]);
  const [activeDomain, setActiveDomain] = useState<'all' | ConceptDomain>('all');
  const [topicsOpen, setTopicsOpen] = useState(false);
  const dictation = useSpeechDictation();
  const [draft, setDraft] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [dynamicSuggestions, setDynamicSuggestions] = useState<DynamicPromptChip[] | null>(
    null,
  );
  const [latestDepthBadge, setLatestDepthBadge] = useState<
    'Intuition' | 'Mechanism' | 'First Principles'
  >('Intuition');
  const logRef = useRef<HTMLDivElement | null>(null);

  // When launched for a specific Science Root from Rounds Map, seed a focused Socratic opener
  useEffect(() => {
    if (!focusConceptId) return;
    const starter = buildConceptStarterMessage(focusConceptId);
    setMessages([starter]);
    setDynamicSuggestions(null);
    setLatestDepthBadge('Intuition');
    if (starter.domain) {
      setActiveDomain(starter.domain);
    }
  }, [focusConceptId]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages, isThinking]);

  const sendScienceMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isThinking) return;

    const historySnapshot = messages
      .slice(-10)
      .map((m) => ({
        sender: m.sender,
        text: m.followUpQuestion ? `${m.text}\n${m.followUpQuestion}` : m.text,
      }));
    const playerTurnCount = messages.filter((m) => m.sender === 'player').length + 1;
    const localMeta = lesson?.reply(trimmed, playerTurnCount) ?? generateScienceTutorReply(trimmed, playerTurnCount);

    setMessages((prev) => [
      ...prev,
      {
        id: `sci-p-${Date.now()}`,
        sender: 'player',
        text: trimmed,
      },
    ]);
    setDraft('');
    setIsThinking(true);

    try {
      let usedAi = false;
      if (auth?.currentUser) {
        try {
          const idToken = await auth.currentUser.getIdToken();
          const aiResp = await requestAiScienceTutorReply({
            idToken,
            userMessage: trimmed,
            history: historySnapshot,
            activeDomain,
            focusConceptId,
            caseContext,
          });
          if (aiResp.mode === 'ai' && aiResp.reply) {
            usedAi = true;
            const nextDepth = aiResp.depthBadge ?? 'Mechanism';
            setMessages((prev) => [
              ...prev,
              {
                id: `sci-t-${Date.now() + 1}`,
                sender: 'tutor',
                text: aiResp.reply!,
                domain: aiResp.domain ?? localMeta.domain,
                depthBadge: nextDepth,
                followUpQuestion: aiResp.followUpQuestion || undefined,
              },
            ]);
            setLatestDepthBadge(nextDepth);
            if (Array.isArray(aiResp.suggestions) && aiResp.suggestions.length > 0) {
              setDynamicSuggestions(
                aiResp.suggestions.map((s, idx) => ({
                  id: `dyn-${Date.now()}-${idx}`,
                  label: s.label,
                  question: s.question,
                  domain: s.domain,
                })),
              );
            }
            const recordedDepth: ConceptDepth =
              nextDepth === 'First Principles'
                ? 'deep_dive'
                : nextDepth === 'Mechanism'
                  ? 'applied'
                  : 'intuition';
            if(localMeta.conceptIds.length) onRecordScienceConcepts(localMeta.conceptIds, recordedDepth);
          }
        } catch {
          // Fall through to local offline mentor below
        }
      }

      if (!usedAi) {
        setMessages((prev) => [
          ...prev,
          {
            id: `sci-t-${Date.now() + 1}`,
            sender: 'tutor',
            text: localMeta.text,
            domain: localMeta.domain,
            depthBadge: localMeta.depthBadge,
            followUpQuestion: localMeta.followUpQuestion,
          },
        ]);
        setLatestDepthBadge(localMeta.depthBadge);
        if(localMeta.conceptIds.length) onRecordScienceConcepts(localMeta.conceptIds, localMeta.recommendedDepth);
      }
    } finally {
      setIsThinking(false);
    }
  };

  // Respect the player's Guidance Level (Adaptive / Guided / Independent)
  const promptCap =
    scaffolding.possibilitiesMode === 'freeform'
      ? 0
      : scaffolding.possibilitiesMode === 'fading'
        ? 2
        : 4;

  const basePrompts = dynamicSuggestions ?? lesson?.prompts ?? CASE_1_SCIENCE_PROMPTS;
  const domainFiltered = basePrompts.filter(
    (p) => activeDomain === 'all' || p.domain === activeDomain,
  );
  const filteredPrompts = (
    dynamicSuggestions && domainFiltered.length === 0 ? dynamicSuggestions : domainFiltered
  ).slice(0, promptCap);

  return (
    <div className="science-tutor-shell" aria-label="Conversation with Dr. Noor">
      {/* Dialogue Thread */}
      <div className="thread-scroll" ref={logRef} aria-live="polite">
        {messages.map((msg, index) => (
          <ChatRow key={msg.id} player={msg.sender === 'player'} portrait="science_noor">
            <div className={msg.sender === 'player' ? 'msg-bubble' : 'msg-bubble science-msg--tutor'}>
              <div className="msg-meta">
                <span className="msg-author">{msg.sender === 'player' ? 'You' : 'Dr. Noor'}</span>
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
              {onShowScience && msg.sender === 'tutor' && index === messages.length - 1 && (
                <button className="btn btn--sm science-show" type="button" onClick={() => {
                  const question = messages[index - 1]?.text ?? '';
                  if (caseFile.case_id !== 'pcp_003_asthma') {
                    onShowScience();
                    return;
                  }
                  onShowScience(/inhaler|albuterol|medicine/i.test(question) ? 3 :
                    /wheez|whistl|exhal|breathing out/i.test(question) ? 2 :
                    /airflow|normal|airway/i.test(question) ? 1 : 0);
                }}>
                  <Layers size={14} aria-hidden="true" /> Show me the science
                </button>
              )}
            </div>
          </ChatRow>
        ))}
        {isThinking && (
          <ChatRow player={false} portrait="science_noor">
            <div className="msg-bubble" role="status">Dr. Noor is thinking…</div>
          </ChatRow>
        )}
      </div>

      {topicsOpen && (
        <div className="science-options">
          <div className="science-options-header">
            <strong>Explore topics</strong>
            <span>{latestDepthBadge}</span>
            <select
              aria-label="Filter topics by subject"
              value={activeDomain}
              onChange={(event) => setActiveDomain(event.target.value as typeof activeDomain)}
            >
              {DOMAIN_FILTERS.map(({ id, label }) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
          </div>
          {filteredPrompts.length > 0 ? (
            <div
              className="science-prompts-row"
              aria-label={dynamicSuggestions ? 'Follow-up questions' : 'Curiosity starter questions'}
            >
              {filteredPrompts.map((prompt) => (
                <button
                  key={prompt.id}
                  type="button"
                  className="science-prompt-chip"
                  disabled={isThinking}
                  onClick={() => {
                    setTopicsOpen(false);
                    void sendScienceMessage(prompt.question);
                  }}
                >
                  {DOMAIN_FILTERS.find(({ id }) => id === prompt.domain)?.icon}
                  <span>{prompt.label}</span>
                </button>
              ))}
            </div>
          ) : (
            <span className="science-empty">Ask Dr. Noor a question in your own words.</span>
          )}
        </div>
      )}
      <div className="thread-composer">
        <ChatComposer
          id="science-tutor-input"
          recipient="Dr. Noor"
          placeholder="Ask Dr. Noor…"
          draft={draft}
          setDraft={setDraft}
          busy={isThinking}
          dictation={dictation}
          pauseVoice={caseFile.case_id === 'pcp_005_uti'}
          onSubmit={(event) => {
            event.preventDefault();
            dictation.stop();
            void sendScienceMessage(draft);
          }}
        >
          <button
            type="button"
            className="btn btn--sm"
            aria-expanded={topicsOpen}
            aria-label={topicsOpen ? 'Hide topics' : 'Explore topics'}
            title={topicsOpen ? 'Hide topics' : 'Explore topics'}
            onClick={() => setTopicsOpen(!topicsOpen)}
          >
            <Sparkles size={16} aria-hidden="true" />
          </button>
        </ChatComposer>
      </div>
    </div>
  );
};
