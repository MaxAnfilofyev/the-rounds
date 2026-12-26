import React, { useState } from 'react';
import {
  Atom,
  BookOpen,
  Compass,
  FlaskConical,
  Layers,
  Microscope,
  RefreshCw,
  Sliders,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ConceptDepth,
  ConceptDomain,
  GlossaryTerm,
  PlayerState,
  ScaffoldingOverride,
} from '../types/rounds';
import {
  CONCEPT_CATALOG,
  SKILL_TREE_CATALOG,
} from '../lib/playerState';
import {
  evaluateCaseDirector,
  ROTATION_SPIRAL_BLUEPRINTS,
  type CaseDirectorRecommendation,
} from '../lib/caseDirector';
import { GlossaryText } from './GlossaryText';
import { ModalDialog } from './ModalDialog';

interface SkillTreeGlossaryModalProps {
  open: boolean;
  initialTab: 'skills' | 'roots' | 'glossary';
  playerState: PlayerState;
  glossaryTerms: GlossaryTerm[];
  onClose: () => void;
  onChangeScaffoldingOverride: (override: ScaffoldingOverride) => void;
  onDirectorAction: (action: CaseDirectorRecommendation['suggestedActionType']) => void;
  onOpenScienceLab: (conceptId?: string) => void;
  onSimulateDecay: (skillId: string) => void;
  onResetState: () => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

const DOMAIN_META: Record<
  ConceptDomain,
  { label: string; subtitle: string; icon: React.ReactNode }
> = {
  anatomy: {
    label: 'Anatomy',
    subtitle: 'Structure & bedside landmarks',
    icon: <Layers size={14} aria-hidden="true" />,
  },
  physics: {
    label: 'Physics',
    subtitle: 'Pressure, flow & acoustics',
    icon: <Atom size={14} aria-hidden="true" />,
  },
  biology: {
    label: 'Biology',
    subtitle: 'Microbes, cells & immunity',
    icon: <Microscope size={14} aria-hidden="true" />,
  },
  chemistry: {
    label: 'Chemistry',
    subtitle: 'Drugs, barriers & kinetics',
    icon: <FlaskConical size={14} aria-hidden="true" />,
  },
};

const DEPTH_LABELS: Record<ConceptDepth, string> = {
  unseen: 'Unseen',
  intuition: 'Bedside Intuition',
  deep_dive: 'Deep Dive Explored',
  applied: 'Applied in Clinic',
};

const DEPTH_STEPS: ConceptDepth[] = ['intuition', 'deep_dive', 'applied'];

export const SkillTreeGlossaryModal: React.FC<SkillTreeGlossaryModalProps> = ({
  open,
  initialTab,
  playerState,
  glossaryTerms,
  onClose,
  onChangeScaffoldingOverride,
  onDirectorAction,
  onOpenScienceLab,
  onSimulateDecay,
  onResetState,
  onSelectTerm,
}) => {
  const [tab, setTab] = useState<'skills' | 'roots' | 'glossary'>(initialTab);
  const [showRawJson, setShowRawJson] = useState(false);

  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  const foundations = SKILL_TREE_CATALOG.filter((s) => s.layer === 'foundations');
  const integration = SKILL_TREE_CATALOG.filter((s) => s.layer === 'integration');
  const director = evaluateCaseDirector(playerState);

  const masteredCount = Object.values(playerState.skills).filter(
    (s) => s.delegation_unlocked,
  ).length;
  const exploredRootsCount = CONCEPT_CATALOG.filter(
    (c) => (playerState.concepts[c.id]?.depth ?? 'unseen') !== 'unseen',
  ).length;

  const modalTitle =
    tab === 'glossary'
      ? 'Passive Pocket Glossary'
      : tab === 'roots'
        ? 'Rounds Map · Deeper Science Roots'
        : 'Rounds Map · Rotations & Skills';

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      wide
      title={modalTitle}
      subtitle="Your clinical rotations, bedside skills, and science notes—saved automatically on this device."
      footer={
        <>
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => setShowRawJson((prev) => !prev)}
          >
            {showRawJson ? 'Hide Saved Data' : 'View Saved Data'}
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
      {/* Navigation Tabs */}
      <div className="rounds-map-tabs" role="tablist" aria-label="Rounds Map sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'skills'}
          className={`btn btn--sm ${tab === 'skills' ? 'btn--primary' : ''}`}
          onClick={() => setTab('skills')}
        >
          <Layers size={14} aria-hidden="true" />
          <span>Canopy · Clinical ({masteredCount} Mastered)</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'roots'}
          className={`btn btn--sm ${tab === 'roots' ? 'btn--primary' : ''}`}
          onClick={() => setTab('roots')}
        >
          <Atom size={14} aria-hidden="true" />
          <span>
            Roots · Science ({exploredRootsCount}/{CONCEPT_CATALOG.length})
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'glossary'}
          className={`btn btn--sm ${tab === 'glossary' ? 'btn--primary' : ''}`}
          onClick={() => setTab('glossary')}
        >
          <BookOpen size={14} aria-hidden="true" />
          <span>Pocket Glossary ({playerState.pocket_glossary.length})</span>
        </button>
      </div>

      {/* Case Director Recommendation + Pacing Control (shown on Canopy & Roots tabs) */}
      {tab !== 'glossary' && (
        <div className="director-banner-grid">
          <section
            className={`debrief-box ${
              director.priority === 'refresher' || director.priority === 'consolidate'
                ? 'debrief-box--ochre'
                : 'debrief-box--jade'
            }`}
            aria-label="Recommended next step"
          >
            <div className="director-head-row">
              <div>
                <p className="section-kicker" style={{ margin: 0, color: 'var(--jade)' }}>
                  <Compass size={12} aria-hidden="true" style={{ verticalAlign: '-1px', marginInlineEnd: '0.28rem' }} />
                  Next Step · {director.flowChannelLabel}
                </p>
                <strong className="director-headline">{director.headline}</strong>
              </div>
              <span className="meta-chip meta-chip--mono">
                {director.currentLayer.name}
              </span>
            </div>

            <p style={{ margin: '0.32rem 0 0.48rem', fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              {director.rationale}
            </p>

            <div className="director-footer-row">
              <span className="director-dimension-pill">
                <strong>Focus:</strong> {director.oneNewDimension}
              </span>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                onClick={() => onDirectorAction(director.suggestedActionType)}
              >
                <Sparkles size={13} aria-hidden="true" />
                <span>{director.suggestedActionLabel}</span>
              </button>
            </div>
          </section>

          {/* Clinical Guidance Level Override */}
          <section className="debrief-box pacing-control-box" aria-label="Clinical guidance level">
            <p className="section-kicker" style={{ margin: '0 0 0.2rem' }}>
              <Sliders size={12} aria-hidden="true" style={{ verticalAlign: '-1px', marginInlineEnd: '0.28rem' }} />
              Guidance Level
            </p>
            <p style={{ margin: '0 0 0.5rem', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
              Adjusts attending prompts, highlighted clues, vital check reminders, and differential starters.
            </p>
            <div className="pacing-segmented" role="group" aria-label="Clinical guidance preference">
              {(
                [
                  { id: 'auto', label: 'Adaptive' },
                  { id: 'guided', label: 'Guided' },
                  { id: 'freeform', label: 'Independent' },
                ] as const
              ).map((option) => {
                const active = (playerState.scaffolding_override ?? 'auto') === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    className={`pacing-seg-btn ${active ? 'pacing-seg-btn--active' : ''}`}
                    aria-pressed={active}
                    onClick={() => onChangeScaffoldingOverride(option.id)}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 1: CANOPY (Clinical Skills + 5-Case Rotation Roadmap) */}
      {tab === 'skills' && (
        <div style={{ display: 'grid', gap: '1.1rem' }}>
          {/* Clinical Rotations Roadmap */}
          <div>
            <p className="section-kicker">Clinical Rotations · Step-by-Step Progression</p>
            <div className="spiral-roadmap-grid">
              {ROTATION_SPIRAL_BLUEPRINTS.map((bp) => {
                const completed = playerState.completed_cases.some(
                  (c) => c.case_id === bp.id && c.diagnosis_matched,
                );
                return (
                  <article
                    key={bp.id}
                    className={`spiral-step-card ${
                      bp.playable ? 'spiral-step-card--live' : ''
                    } ${completed ? 'spiral-step-card--done' : ''}`}
                  >
                    <div className="spiral-step-head">
                      <span className="meta-chip meta-chip--mono">
                        Case #{bp.caseNumber} · S{bp.stage}
                      </span>
                      <span className="spiral-step-status">
                        {completed ? 'Completed ✓' : bp.playable ? 'Active Case' : 'Upcoming'}
                      </span>
                    </div>
                    <strong style={{ fontSize: '0.86rem', color: 'var(--ink)' }}>
                      {bp.title}
                    </strong>
                    <span style={{ fontSize: '0.73rem', color: 'var(--jade)', fontWeight: 600 }}>
                      {bp.specialtyLabel} · {bp.entryModeLabel}
                    </span>
                    <p style={{ margin: '0.2rem 0 0', fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                      <strong>New focus:</strong> {bp.newDimension}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>

          <div>
            <p className="section-kicker">Canopy · Layer 1 Foundations (Atomic Bedside Craft)</p>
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
                      <strong style={{ fontSize: '0.9rem' }}>
                        <GlossaryText
                          text={meta.label}
                          terms={glossaryTerms}
                          onSelectTerm={onSelectTerm}
                        />
                      </strong>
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
                      <GlossaryText
                        text={meta.description}
                        terms={glossaryTerms}
                        onSelectTerm={onSelectTerm}
                      />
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
                        Refresher:{' '}
                        <GlossaryText
                          text={node?.refresher_reason ?? ''}
                          terms={glossaryTerms}
                          onSelectTerm={onSelectTerm}
                        />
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
            <p className="section-kicker">Canopy · Layer 2 Integration (Clinical Judgment)</p>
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
                      <strong style={{ fontSize: '0.9rem' }}>
                        <GlossaryText
                          text={meta.label}
                          terms={glossaryTerms}
                          onSelectTerm={onSelectTerm}
                        />
                      </strong>
                      <span className="skill-level-pill">
                        L{node?.effective_level ?? 1}
                      </span>
                    </div>
                    <p style={{ margin: '0.3rem 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                      <GlossaryText
                        text={meta.description}
                        terms={glossaryTerms}
                        onSelectTerm={onSelectTerm}
                      />
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ROOTS (Science Concepts: Anatomy · Physics · Biology · Chemistry) */}
      {tab === 'roots' && (
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="roots-lab-callout">
            <div>
              <strong style={{ fontSize: '0.9rem', color: 'var(--ink)' }}>
                Grow Deeper Only When Curious
              </strong>
              <p style={{ margin: '0.18rem 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                Solving cases plants bedside intuition; optional 60-second Debrief Labs deepen a root into Physics, Biology, and Chemistry.
              </p>
            </div>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => onOpenScienceLab()}
            >
              <FlaskConical size={13} aria-hidden="true" />
              <span>Open Case #1 Science Lab</span>
            </button>
          </div>

          <div className="roots-domain-grid">
            {(['anatomy', 'physics', 'biology', 'chemistry'] as ConceptDomain[]).map(
              (domain) => {
                const meta = DOMAIN_META[domain];
                const items = CONCEPT_CATALOG.filter((c) => c.domain === domain);
                const stats = director.domainCounts[domain];
                return (
                  <section key={domain} className="roots-domain-section">
                    <header className="roots-domain-header">
                      <span className="roots-domain-title">
                        {meta.icon}
                        <span>{meta.label}</span>
                      </span>
                      <span className="meta-chip meta-chip--mono">
                        {stats.explored}/{stats.total} active
                      </span>
                    </header>
                    <p className="roots-domain-sub">{meta.subtitle}</p>

                    <div className="roots-card-stack">
                      {items.map((concept) => {
                        const state = playerState.concepts[concept.id];
                        const depth: ConceptDepth = state?.depth ?? 'unseen';
                        const depthIndex =
                          depth === 'unseen'
                            ? 0
                            : depth === 'intuition'
                              ? 1
                              : depth === 'deep_dive'
                                ? 2
                                : 3;
                        return (
                          <article
                            key={concept.id}
                            className={`root-concept-card ${
                              depthIndex >= 2
                                ? 'root-concept-card--deep'
                                : depthIndex === 1
                                  ? 'root-concept-card--intuition'
                                  : ''
                            }`}
                          >
                            <div className="root-concept-head">
                              <strong style={{ fontSize: '0.85rem' }}>
                                <GlossaryText
                                  text={concept.label}
                                  terms={glossaryTerms}
                                  onSelectTerm={onSelectTerm}
                                />
                              </strong>
                              <span
                                className={`root-depth-pill root-depth-pill--${depth}`}
                              >
                                {DEPTH_LABELS[depth]}
                              </span>
                            </div>
                            <p style={{ margin: '0.24rem 0 0.4rem', fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                              <GlossaryText
                                text={concept.plainHook}
                                terms={glossaryTerms}
                                onSelectTerm={onSelectTerm}
                              />
                            </p>
                            <div className="root-concept-footer">
                              <div
                                className="root-depth-pips"
                                aria-label={`Concept depth: ${DEPTH_LABELS[depth]}`}
                              >
                                {DEPTH_STEPS.map((step, idx) => (
                                  <span
                                    key={step}
                                    className={`root-pip ${
                                      depthIndex > idx ? 'root-pip--filled' : ''
                                    }`}
                                    title={DEPTH_LABELS[step]}
                                  />
                                ))}
                                <span className="root-question-hint">
                                  <GlossaryText
                                    text={concept.deepQuestion}
                                    terms={glossaryTerms}
                                    onSelectTerm={onSelectTerm}
                                  />
                                </span>
                              </div>
                              <button
                                type="button"
                                className="btn btn--ghost btn--sm root-ask-btn"
                                onClick={() => onOpenScienceLab(concept.id)}
                              >
                                Ask Dr. Noor →
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                );
              },
            )}
          </div>
        </div>
      )}

      {/* TAB 3: POCKET GLOSSARY */}
      {tab === 'glossary' && (
        <div>
          {playerState.pocket_glossary.length === 0 ? (
            <div className="catalog-locked-card">
              Your Pocket Glossary auto-logs every lightly underlined medical term you click while reading the chart or speaking with Dr. Chen. Try clicking a dotted-underlined word like <em>otalgia</em> or <em>tympanic</em>!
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
        <pre className="mono-code-block" aria-label="Saved progress data">
          {JSON.stringify(playerState, null, 2)}
        </pre>
      )}
    </ModalDialog>
  );
};
