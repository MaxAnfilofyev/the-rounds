import React, { useState } from 'react';
import {
  AlertCircle,
  Compass,
  HelpCircle,
  PanelRightClose,
  PanelRightOpen,
  RefreshCw,
  Send,
} from 'lucide-react';
import type { AttendingMessage, CaseFile, GlossaryTerm } from '../types/rounds';
import type { TeamMemberChip } from '../data/catalogItems';
import { GlossaryText } from './GlossaryText';
import type { UiStageTier } from './TopLedgerStrip';

interface SocraticAttendingPaneProps {
  caseFile: CaseFile;
  uiStage: UiStageTier;
  collapsed: boolean;
  onToggleCollapse: () => void;
  anchorContext: string;
  showSecondOpinionBanner: boolean;
  activeDelegate: TeamMemberChip | null;
  activeRefresherCount: number;
  messages: AttendingMessage[];
  onAskAttending: (question: string) => void;
  onRequestNudge: () => void;
  onSelectTerm: (term: GlossaryTerm) => void;
  onJumpToBedside: () => void;
  onOpenSkillTree: () => void;
}

export const SocraticAttendingPane: React.FC<SocraticAttendingPaneProps> = ({
  caseFile,
  uiStage,
  collapsed,
  onToggleCollapse,
  anchorContext,
  showSecondOpinionBanner,
  activeDelegate,
  activeRefresherCount,
  messages,
  onAskAttending,
  onRequestNudge,
  onSelectTerm,
  onJumpToBedside,
  onOpenSkillTree,
}) => {
  const [question, setQuestion] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;
    onAskAttending(trimmed);
    setQuestion('');
  };

  if (collapsed) {
    return (
      <button
        type="button"
        className="attending-collapsed-bar"
        onClick={onToggleCollapse}
        aria-expanded={false}
        aria-label="Expand Dr. Maya Lin Attending rail"
      >
        <PanelRightOpen size={18} aria-hidden="true" />
        <span className="attending-collapsed-label">Dr. Maya Lin · Attending</span>
      </button>
    );
  }

  return (
    <aside className="folio-pane attending-pane" aria-label="Socratic Attending">
      <div className="attending-header">
        <div>
          <h2 className="attending-title">Dr. Maya Lin · Attending</h2>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <button
            type="button"
            className="btn btn--sm"
            style={{
              background: 'rgba(251, 250, 245, 0.14)',
              borderColor: 'rgba(251, 250, 245, 0.32)',
              color: '#fbfaf5',
            }}
            onClick={onRequestNudge}
          >
            <Compass size={13} aria-hidden="true" />
            <span>Nudge</span>
          </button>
          <button
            type="button"
            className="btn btn--sm"
            style={{
              background: 'transparent',
              borderColor: 'rgba(251, 250, 245, 0.25)',
              color: '#fbfaf5',
              paddingInline: '0.42rem',
            }}
            onClick={onToggleCollapse}
            aria-expanded={true}
            aria-label="Collapse Attending rail"
            title="Collapse Attending rail"
          >
            <PanelRightClose size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Live Context Anchor Pill */}
      <div className="attending-anchor-bar">
        <span>Anchored: {anchorContext}</span>
        <span>Stage {uiStage === 3 ? '3–4' : uiStage}</span>
      </div>

      {/* Stage 2+: Inline Second-Opinion Nudge when relevant */}
      {uiStage >= 2 && showSecondOpinionBanner && (
        <div className="attending-advisor-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, color: 'var(--ochre)' }}>
            <AlertCircle size={14} aria-hidden="true" />
            <span>Second-Opinion Nudge</span>
          </div>
          <p style={{ margin: '0.2rem 0 0.4rem' }}>
            You&apos;re drafting SOAP before visualizing both tympanic membranes or checking temperature.
          </p>
          <button type="button" className="btn btn--sm" onClick={onJumpToBedside}>
            Return to Bedside View
          </button>
        </div>
      )}

      {/* Stage 3-4: Refresher / Delegation Override Banner */}
      {uiStage >= 3 && (activeDelegate || activeRefresherCount > 0) && (
        <div className="attending-advisor-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, color: 'var(--ochre)' }}>
            <RefreshCw size={14} aria-hidden="true" />
            <span>
              {activeDelegate
                ? `Delegate Audit · ${activeDelegate.shortRole}`
                : `Refresher Active (${activeRefresherCount})`}
            </span>
          </div>
          <p style={{ margin: '0.2rem 0 0' }}>
            {activeDelegate
              ? activeDelegate.caveat
              : 'One quick rationale check restores full delegation autonomy.'}
          </p>
          {activeRefresherCount > 0 && (
            <button
              type="button"
              className="btn btn--sm"
              style={{ marginBlockStart: '0.35rem' }}
              onClick={onOpenSkillTree}
            >
              Inspect Refresher
            </button>
          )}
        </div>
      )}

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
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.67rem' }}>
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
            <HelpCircle
              size={12}
              aria-hidden="true"
              style={{ display: 'inline', marginInlineEnd: 3 }}
            />
            What next?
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
            <Send size={14} aria-hidden="true" />
          </button>
        </form>
      </div>
    </aside>
  );
};
