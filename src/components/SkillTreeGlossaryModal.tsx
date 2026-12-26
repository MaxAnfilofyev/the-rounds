import React, { useState } from 'react';
import { BookOpen, Layers, RefreshCw, Trash2 } from 'lucide-react';
import type { PlayerState } from '../types/rounds';
import { SKILL_TREE_CATALOG } from '../lib/playerState';
import { ModalDialog } from './ModalDialog';

interface SkillTreeGlossaryModalProps {
  open: boolean;
  initialTab: 'skills' | 'glossary';
  playerState: PlayerState;
  onClose: () => void;
  onSimulateDecay: (skillId: string) => void;
  onResetState: () => void;
}

export const SkillTreeGlossaryModal: React.FC<SkillTreeGlossaryModalProps> = ({
  open,
  initialTab,
  playerState,
  onClose,
  onSimulateDecay,
  onResetState,
}) => {
  const [tab, setTab] = useState<'skills' | 'glossary'>(initialTab);
  const [showRawJson, setShowRawJson] = useState(false);

  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const foundations = SKILL_TREE_CATALOG.filter((s) => s.layer === 'foundations');
  const integration = SKILL_TREE_CATALOG.filter((s) => s.layer === 'integration');

  const masteredCount = Object.values(playerState.skills).filter(
    (s) => s.delegation_unlocked,
  ).length;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      wide
      title={tab === 'skills' ? 'Skill Tree & Decay-Aware Mastery' : 'Passive Pocket Glossary'}
      subtitle="Persisted automatically in localStorage (the_rounds_player_state_v1) — zero streaks or hearts."
      footer={
        <>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => setShowRawJson((prev) => !prev)}
          >
            {showRawJson ? 'Hide player_state JSON' : 'Inspect player_state JSON'}
          </button>
          <button type="button" className="btn btn--sm" onClick={onResetState}>
            <Trash2 size={14} aria-hidden="true" />
            <span>Reset Local Progress</span>
          </button>
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Done
          </button>
        </>
      }
    >
      <div style={{ display: 'flex', gap: '0.5rem', marginBlockEnd: '1rem' }}>
        <button
          type="button"
          className={`btn btn--sm ${tab === 'skills' ? 'btn--primary' : ''}`}
          onClick={() => setTab('skills')}
        >
          <Layers size={14} aria-hidden="true" />
          <span>Skill Tree ({masteredCount} Mastered)</span>
        </button>
        <button
          type="button"
          className={`btn btn--sm ${tab === 'glossary' ? 'btn--primary' : ''}`}
          onClick={() => setTab('glossary')}
        >
          <BookOpen size={14} aria-hidden="true" />
          <span>Pocket Glossary ({playerState.pocket_glossary.length})</span>
        </button>
      </div>

      {tab === 'skills' ? (
        <div style={{ display: 'grid', gap: '1.15rem' }}>
          <div className="debrief-box">
            <p className="section-kicker" style={{ margin: 0 }}>
              Rotation &amp; Session Goals
            </p>
            <ul className="soap-list">
              <li>
                <strong>Case Goal:</strong> Solve with zero unverified red flags &amp; review the Known vs. Untested split.
              </li>
              <li>
                <strong>Rotation Goal:</strong> Earn Level 3 delegation on 2–3 core skills in Stage 1 ({masteredCount}/3 unlocked).
              </li>
              <li>
                <strong>Decay Rule:</strong> Missed checks or elapsed stability intervals flag a gentle 1-question Attending refresher rather than demoting your clinic rank.
              </li>
            </ul>
          </div>

          <div>
            <p className="section-kicker">Layer 1 · Foundations (Atomic Sub-Skills)</p>
            <div className="skill-grid">
              {foundations.map((meta) => {
                const node = playerState.skills[meta.id];
                const hasRefresher = Boolean(node?.refresher_reason);
                const mastered = Boolean(node?.delegation_unlocked);
                return (
                  <div
                    key={meta.id}
                    className={`skill-card ${
                      hasRefresher
                        ? 'skill-card--refresher'
                        : mastered
                          ? 'skill-card--mastered'
                          : ''
                    }`}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        gap: '0.4rem',
                      }}
                    >
                      <strong style={{ fontSize: '0.9rem' }}>{meta.label}</strong>
                      <span
                        className={`skill-level-pill ${
                          hasRefresher
                            ? 'skill-level-pill--refresher'
                            : mastered
                              ? 'skill-level-pill--mastered'
                              : ''
                        }`}
                      >
                        L{node?.level ?? 1} → Eff L{node?.effective_level ?? 1}
                      </span>
                    </div>
                    <p style={{ margin: '0.3rem 0 0.45rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                      {meta.description}
                    </p>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.72rem',
                        color: 'var(--ink-subtle)',
                      }}
                    >
                      Passes: {node?.rationale_passes ?? 0} · Stability: {node?.stability_days ?? 5}d ·{' '}
                      {mastered ? 'Delegation ON' : 'Solo'}
                    </div>
                    {hasRefresher && (
                      <p style={{ margin: '0.35rem 0 0', fontSize: '0.77rem', color: 'var(--ochre)', fontWeight: 600 }}>
                        Refresher: {node?.refresher_reason}
                      </p>
                    )}
                    {!hasRefresher && (meta.id === 'vitals_bp' || meta.id === 'otoscope' || meta.id === 'vitals_temp') && (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        style={{ marginBlockStart: '0.35rem', paddingInline: 0 }}
                        onClick={() => onSimulateDecay(meta.id)}
                      >
                        <RefreshCw size={12} aria-hidden="true" />
                        <span>Test Refresher Flag</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <p className="section-kicker">Layer 2 · Integration (Cross-Skill Chains)</p>
            <div className="skill-grid">
              {integration.map((meta) => {
                const node = playerState.skills[meta.id];
                return (
                  <div key={meta.id} className="skill-card">
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'baseline',
                        gap: '0.4rem',
                      }}
                    >
                      <strong style={{ fontSize: '0.9rem' }}>{meta.label}</strong>
                      <span className="skill-level-pill">
                        L{node?.effective_level ?? 1}
                      </span>
                    </div>
                    <p style={{ margin: '0.3rem 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                      {meta.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div>
          {playerState.pocket_glossary.length === 0 ? (
            <div className="catalog-locked-card">
              Your Pocket Glossary auto-logs every lightly underlined medical term you click while reading the chart or speaking with Dr. Maya Lin. Try clicking a dotted-underlined word like <em>otalgia</em> or <em>tympanic</em>!
            </div>
          ) : (
            <div className="skill-grid">
              {playerState.pocket_glossary.map((entry) => (
                <article key={entry.term} className="skill-card">
                  <strong
                    style={{
                      fontFamily: 'var(--font-serif)',
                      fontSize: '1.08rem',
                      textTransform: 'capitalize',
                    }}
                  >
                    {entry.term}
                  </strong>
                  <p style={{ margin: '0.28rem 0 0.4rem', fontSize: '0.84rem' }}>
                    {entry.plain_english}
                  </p>
                  <div
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '0.74rem',
                      color: 'var(--jade)',
                    }}
                  >
                    Roots: {entry.roots}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {showRawJson && (
        <pre className="mono-code-block" aria-label="Stored player_state JSON">
          {JSON.stringify(playerState, null, 2)}
        </pre>
      )}
    </ModalDialog>
  );
};
