import React, { useState } from 'react';
import {
  ArrowUp,
  CheckCircle2,
  Lightbulb,
  Plus,
  RotateCcw,
  Strikethrough,
  X,
} from 'lucide-react';
import type {
  CaseFile,
  ChartFinding,
  GlossaryTerm,
  PlanCategory,
  SoapDraft,
} from '../types/rounds';
import type { ScaffoldingProfile } from '../lib/scaffolding';
import { LeafSprig } from './BotanicalVisuals';
import { DictationMicButton } from './DictationMicButton';
import { GlossaryText } from './GlossaryText';
import type { VisiblePatientIdentity } from './TopLedgerStrip';

interface LivingCaseNotesPanelProps {
  caseFile: CaseFile;
  patientIdentity: VisiblePatientIdentity;
  scaffolding: ScaffoldingProfile;
  measuredVitals: Record<string, string>;
  findings: ChartFinding[];
  soapDraft: SoapDraft;
  onChangeSoap: (updater: (prev: SoapDraft) => SoapDraft) => void;
  onAttemptFinalize: () => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

/**
 * Starter ideas shown ONLY in Guided mode (Stage 1)
 * or on-demand single hint in Stage 2 ('fading') — completely absent in Stage 3-4 ('freeform').
 */
const DEFAULT_IDEAS = [
  {
    label: 'Middle Ear Infection (Acute Otitis Media)',
    suggestedTest: 'Look at both eardrums with the Ear Scope',
  },
  {
    label: "Swimmer's Ear (Outer Ear Canal)",
    suggestedTest: 'Check swimming history & press outer ear flap',
  },
  {
    label: 'Blocked Ear Tube from Recent Cold',
    suggestedTest: 'Check if eardrum looks inflamed or just dull',
  },
];

export const LivingCaseNotesPanel: React.FC<LivingCaseNotesPanelProps> = ({
  caseFile,
  patientIdentity,
  scaffolding,
  measuredVitals,
  findings,
  soapDraft,
  onChangeSoap,
  onAttemptFinalize,
  onSelectTerm,
}) => {
  const [addingNote, setAddingNote] = useState(false);
  const [customClue, setCustomClue] = useState('');

  // Free-form Competing Possibilities composer state
  const [possibilityInput, setPossibilityInput] = useState('');
  const [howToTestInput, setHowToTestInput] = useState('');
  const [showFadingHint, setShowFadingHint] = useState(false);
  const [rulingOutId, setRulingOutId] = useState<string | null>(null);
  const [ruleOutDraft, setRuleOutDraft] = useState('');

  const handleAddStoryNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customClue.trim();
    if (!trimmed) return;
    onChangeSoap((prev) => ({
      ...prev,
      subjectivePinned: prev.subjectivePinned.includes(trimmed)
        ? prev.subjectivePinned
        : [...prev.subjectivePinned, trimmed],
    }));
    setCustomClue('');
    setAddingNote(false);
  };

  const handleAddPossibility = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = possibilityInput.trim();
    if (!trimmed) return;
    onChangeSoap((prev) => {
      if (
        prev.differentials.some(
          (d) => d.condition.toLowerCase() === trimmed.toLowerCase(),
        )
      ) {
        return prev;
      }
      return {
        ...prev,
        differentials: [
          ...prev.differentials,
          {
            id: `diff-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            condition: trimmed,
            status: 'active',
            howToTest: howToTestInput.trim() || undefined,
          },
        ],
      };
    });
    setPossibilityInput('');
    setHowToTestInput('');
  };

  const promotePossibility = (id: string) => {
    onChangeSoap((prev) => {
      const idx = prev.differentials.findIndex((d) => d.id === id);
      if (idx <= 0) return prev;
      const copy = [...prev.differentials];
      const [item] = copy.splice(idx, 1);
      copy.unshift(item);
      return { ...prev, differentials: copy };
    });
  };

  const confirmRuleOut = (id: string) => {
    const reason =
      ruleOutDraft.trim() || 'Ruled out based on bedside exam & history.';
    onChangeSoap((prev) => ({
      ...prev,
      differentials: prev.differentials.map((d) =>
        d.id === id ? { ...d, status: 'ruled_out', ruleOutReason: reason } : d,
      ),
    }));
    setRulingOutId(null);
    setRuleOutDraft('');
  };

  const restorePossibility = (id: string) => {
    onChangeSoap((prev) => ({
      ...prev,
      differentials: prev.differentials.map((d) =>
        d.id === id ? { ...d, status: 'active', ruleOutReason: undefined } : d,
      ),
    }));
  };

  const toggleRx = (rxId: string) => {
    onChangeSoap((prev) => {
      const exists = prev.selectedRxIds.includes(rxId);
      const nextIds = exists
        ? prev.selectedRxIds.filter((x) => x !== rxId)
        : [...prev.selectedRxIds, rxId];
      return {
        ...prev,
        planCategory:
          prev.planCategory ||
          (caseFile.delivery ? caseFile.rx_options.find(rx=>rx.id===rxId)?.category ?? 'follow_up' : rxId === 'rx_watchful_safety' ? 'watchful_waiting' : 'medication'),
        selectedRxIds: nextIds,
      };
    });
  };

  const adultVisit = caseFile.case_id !== 'pcp_001_otitis';
  const STARTER_POSSIBILITY_IDEAS = caseFile.delivery?.ideas ?? (caseFile.case_id==='pcp_005_uti' ? [
    {label:'Cystitis',suggestedTest:'Review urine dipstick and symptoms'},
    {label:'Pyelonephritis',suggestedTest:'Check temperature and flank tenderness'},
    {label:'Vaginitis',suggestedTest:'Ask about discharge and irritation'},
  ] : adultVisit ? caseFile.soap_ground_truth.differentials.map(d=>({label:d.condition ?? (d as unknown as {label:string}).label,suggestedTest:'Compare with the recorded findings'})) : DEFAULT_IDEAS);
  const activeCount = soapDraft.differentials.filter(
    (d) => d.status === 'active',
  ).length;
  const readyToFinish = activeCount > 0 && Boolean(soapDraft.planCategory);

  const nonVitalFindings = findings.filter(
    (f) => f.toolId !== 'vitals_temp' && f.toolId !== 'vitals_bp',
  );
  const hasAnyCheck =
    Boolean(measuredVitals.temp) ||
    Boolean(measuredVitals.hr) ||
    Boolean(measuredVitals.bp) ||
    nonVitalFindings.length > 0;
  const hasUnknownDemographics =
    !patientIdentity.nameKnown ||
    !patientIdentity.ageKnown ||
    !patientIdentity.sexKnown ||
    !patientIdentity.complaintKnown;

  return (
    <aside className="journal-panel" aria-label="Living Case Notes">
      <div className="panel-ornate-header">
        <LeafSprig className="leaf-sprig--left" />
        <h2 className="panel-ornate-title">Living Case Notes</h2>
        <LeafSprig flip className="leaf-sprig--right" />
      </div>

      <div className="notebook-body">
        {/* Optional Patient Identity Block when arrival demographics are unknown */}
        {hasUnknownDemographics && (
          <section className="notes-section" aria-labelledby="notes-id-title">
            <div className="notes-section-head">
              <h3 id="notes-id-title" className="notes-section-title">
                Patient Identity
              </h3>
              <span className="notes-section-hint" style={{ color: 'var(--ochre)' }}>
                Incomplete at arrival
              </span>
            </div>
            <ul className="ruled-list">
              <li>
                <div className="vital-inline-row">
                  <span>• Name</span>
                  <span
                    className={`vital-inline-val ${
                      patientIdentity.nameKnown
                        ? 'vital-inline-val--normal'
                        : 'vital-inline-val--blank'
                    }`}
                  >
                    {patientIdentity.nameDisplay}
                  </span>
                </div>
              </li>
              <li>
                <div className="vital-inline-row">
                  <span>• Age &amp; Sex</span>
                  <span
                    className={`vital-inline-val ${
                      patientIdentity.ageKnown && patientIdentity.sexKnown
                        ? 'vital-inline-val--normal'
                        : 'vital-inline-val--blank'
                    }`}
                  >
                    {patientIdentity.ageDisplay} · {patientIdentity.sexDisplay}
                  </span>
                </div>
              </li>
            </ul>
          </section>
        )}

        {/* 1. PATIENT'S STORY (Symptoms) */}
        <section className="notes-section" aria-labelledby="notes-story-title">
          <div className="notes-section-head">
            <h3 id="notes-story-title" className="notes-section-title">
              Patient&apos;s Story
            </h3>
            <span className="notes-section-hint">(Symptoms)</span>
          </div>

          <ul className="ruled-list">
            {soapDraft.subjectivePinned.length === 0 ? (
              <li style={{ color: 'var(--ink-subtle)', fontStyle: 'italic' }}>
                {scaffolding.noteTakingMode === 'freeform'
                  ? 'Formulate key history points in your own words, or highlight text in chat.'
                  : 'Click a chat bubble or highlight text on the left to add to the story.'}
              </li>
            ) : (
              soapDraft.subjectivePinned.map((clue) => (
                <li key={clue}>
                  <span>
                    •{' '}
                    <GlossaryText
                      text={clue}
                      terms={caseFile.glossary_terms}
                      onSelectTerm={onSelectTerm}
                    />
                  </span>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    style={{ minBlockSize: '22px', padding: '0 0.25rem' }}
                    aria-label={`Remove note: ${clue}`}
                    onClick={() =>
                      onChangeSoap((prev) => ({
                        ...prev,
                        subjectivePinned: prev.subjectivePinned.filter(
                          (c) => c !== clue,
                        ),
                      }))
                    }
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </li>
              ))
            )}
          </ul>

          {addingNote ? (
            <form
              onSubmit={handleAddStoryNote}
              style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', marginBlockStart: '0.4rem' }}
            >
              <div className="input-with-mic">
                <input
                  type="text"
                  className="text-input"
                  placeholder="Write a symptom or history note in your own words…"
                  value={customClue}
                  onChange={(e) => setCustomClue(e.target.value)}
                  autoFocus
                />
                <DictationMicButton
                  value={customClue}
                  onChange={setCustomClue}
                  ariaLabel="Dictate symptom or history note"
                  compact
                />
              </div>
              <button type="submit" className="btn btn--sm btn--primary">
                Add
              </button>
            </form>
          ) : (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              style={{ paddingInline: 0, marginBlockStart: '0.2rem' }}
              onClick={() => setAddingNote(true)}
            >
              <Plus size={12} aria-hidden="true" />
              <span>Write Note in Your Own Words</span>
            </button>
          )}
        </section>

        {/* 2. CHECKS & FINDINGS (Adaptive "Check needed" prompts) */}
        <section className="notes-section" aria-labelledby="notes-checks-title">
          <div className="notes-section-head">
            <h3 id="notes-checks-title" className="notes-section-title">
              Checks &amp; Findings
            </h3>
            <span className="notes-section-hint">
              {scaffolding.vitalPromptMode === 'none'
                ? '(Autonomous)'
                : '(Vital Signs & Exams)'}
            </span>
          </div>

          <ul className="ruled-list">
            {(measuredVitals.temp || scaffolding.vitalPromptMode === 'full') && (
              <li>
                <div className="vital-inline-row">
                  <span>• Temperature</span>
                  <span
                    className={`vital-inline-val ${
                      measuredVitals.temp
                        ? adultVisit ? '' : 'vital-inline-val--abnormal'
                        : 'vital-inline-val--blank'
                    }`}
                  >
                    {measuredVitals.temp
                      ? adultVisit ? measuredVitals.temp : `${measuredVitals.temp} · Fever`
                      : '-- (Check needed)'}
                  </span>
                </div>
              </li>
            )}

            {(measuredVitals.hr || scaffolding.vitalPromptMode === 'full') && (
              <li>
                <div className="vital-inline-row">
                  <span>• Heart Rate &amp; Breathing</span>
                  <span
                    className={`vital-inline-val ${
                      measuredVitals.hr
                        ? 'vital-inline-val--normal'
                        : 'vital-inline-val--blank'
                    }`}
                  >
                    {measuredVitals.hr
                      ? `${measuredVitals.hr} · ${measuredVitals.rr}`
                      : '-- (Check needed)'}
                  </span>
                </div>
              </li>
            )}

            {(measuredVitals.bp || scaffolding.vitalPromptMode === 'full') && (
              <li>
                <div className="vital-inline-row">
                  <span>• Blood Pressure &amp; Weight</span>
                  <span
                    className={`vital-inline-val ${
                      measuredVitals.bp
                        ? 'vital-inline-val--normal'
                        : 'vital-inline-val--blank'
                    }`}
                  >
                    {measuredVitals.bp
                      ? `${measuredVitals.bp} · ${measuredVitals.weight}`
                      : '-- / -- (Check needed)'}
                  </span>
                </div>
              </li>
            )}

            {scaffolding.vitalPromptMode === 'minimal' &&
              (!measuredVitals.temp || !measuredVitals.bp) && (
                <li style={{ color: 'var(--ink-subtle)', fontStyle: 'italic' }}>
                  • Baseline vital signs still incomplete — choose which checks fit this visit.
                </li>
              )}

            {scaffolding.vitalPromptMode === 'none' && !hasAnyCheck && (
              <li style={{ color: 'var(--ink-subtle)', fontStyle: 'italic' }}>
                No checks recorded yet — decide which vital signs, exams, or labs this patient needs.
              </li>
            )}

            {nonVitalFindings.map((f) => (
              <li key={`${f.toolId}-${f.measuredAtMin}`}>
                <span>
                  • <strong>{f.label}:</strong>{' '}
                  <span
                    style={{
                      color:
                        f.status === 'abnormal' ? 'var(--ochre)' : 'var(--ink)',
                    }}
                  >
                    <GlossaryText
                      text={f.summary}
                      terms={caseFile.glossary_terms}
                      onSelectTerm={onSelectTerm}
                    />
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* 3. COMPETING POSSIBILITIES — Free-Form Medical Mystery + Fading Starter Ideas */}
        <section className="notes-section" aria-labelledby="notes-possibilities-title">
          <div className="notes-section-head">
            <h3 id="notes-possibilities-title" className="notes-section-title">
              Competing Possibilities
            </h3>
            <span className="notes-section-hint">
              {scaffolding.possibilitiesMode === 'freeform'
                ? '(Free-form mystery)'
                : '(What could this be?)'}
            </span>
          </div>

          {/* Free-Form Hypothesis + How to Test / Rule Out Form */}
          <form onSubmit={handleAddPossibility} className="freeform-possibility-form">
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
              <label htmlFor="possibility-freeform-input" className="visually-hidden">
                Write a competing possibility
              </label>
              <div className="input-with-mic">
                <input
                  id="possibility-freeform-input"
                  type="text"
                  className="text-input"
                  placeholder={adultVisit ? 'Write a possibility…' : 'Write a possibility (e.g., middle ear infection)…'}
                  value={possibilityInput}
                  onChange={(e) => setPossibilityInput(e.target.value)}
                />
                <DictationMicButton
                  value={possibilityInput}
                  onChange={setPossibilityInput}
                  ariaLabel="Dictate competing possibility"
                  compact
                />
              </div>
              <button
                type="submit"
                className="btn btn--sm btn--primary"
                disabled={!possibilityInput.trim()}
              >
                Add
              </button>
            </div>

            <label htmlFor="possibility-test-input" className="visually-hidden">
              How will you test or rule out this possibility?
            </label>
            <div className="input-with-mic">
              <input
                id="possibility-test-input"
                type="text"
                className="text-input"
                style={{ fontSize: '0.76rem' }}
                placeholder="How will I test or rule this out? (optional)"
                value={howToTestInput}
                onChange={(e) => setHowToTestInput(e.target.value)}
              />
              <DictationMicButton
                value={howToTestInput}
                onChange={setHowToTestInput}
                ariaLabel="Dictate how to test or rule out"
                compact
              />
            </div>
          </form>

          {/* Tier 1 ('guided') Starter Idea Chips — Fade away in Tier 2 & disappear in Tier 3 */}
          {scaffolding.possibilitiesMode === 'guided' && (
            <div className="starter-ideas-bar">
              <span style={{ fontSize: '0.69rem', color: 'var(--ink-subtle)', fontWeight: 600 }}>
                Starter ideas:
              </span>
              {STARTER_POSSIBILITY_IDEAS.map((idea) => (
                <button
                  key={idea.label}
                  type="button"
                  className="starter-idea-chip"
                  onClick={() => {
                    setPossibilityInput(idea.label);
                    setHowToTestInput(idea.suggestedTest);
                  }}
                >
                  + {idea.label}
                </button>
              ))}
            </div>
          )}

          {/* Tier 2 ('fading') Optional Single On-Demand Nudge */}
          {scaffolding.possibilitiesMode === 'fading' && (
            <div style={{ marginBlockEnd: '0.45rem' }}>
              {!showFadingHint ? (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  style={{ paddingInline: 0, fontSize: '0.72rem' }}
                  onClick={() => setShowFadingHint(true)}
                >
                  <Lightbulb size={12} aria-hidden="true" />
                  <span>Need 1 starter idea?</span>
                </button>
              ) : (
                <div className="starter-ideas-bar">
                  <button
                    type="button"
                    className="starter-idea-chip"
                    onClick={() => {
                      setPossibilityInput(STARTER_POSSIBILITY_IDEAS[0].label);
                      setHowToTestInput(STARTER_POSSIBILITY_IDEAS[0].suggestedTest);
                      setShowFadingHint(false);
                    }}
                  >
                    {adultVisit ? 'Consider where the symptoms originate' : 'Idea: Think inner vs. outer ear space (click to draft)'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Ranked Possibilities + Tombstone Ruled-Out Log */}
          {soapDraft.differentials.length === 0 ? (
            <p style={{ margin: '0.15rem 0 0', fontSize: '0.78rem', color: 'var(--ink-subtle)', fontStyle: 'italic' }}>
              List your own hypotheses, how you&apos;ll test them, and strike through mimics as you rule them out.
            </p>
          ) : (
            soapDraft.differentials.map((diff, idx) => {
              const rank =
                diff.status === 'active'
                  ? soapDraft.differentials
                      .slice(0, idx + 1)
                      .filter((d) => d.status === 'active').length
                  : null;

              return (
                <div
                  key={diff.id}
                  className={`possibility-row ${
                    diff.status === 'ruled_out' ? 'possibility-row--ruled-out' : ''
                  }`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.35rem' }}>
                    <div>
                      {diff.status === 'ruled_out' ? (
                        <>
                          <span className="tombstone-title">
                            <GlossaryText
                              text={diff.condition}
                              terms={caseFile.glossary_terms}
                              onSelectTerm={onSelectTerm}
                            />
                          </span>
                          <span className="tombstone-reason">
                            Ruled out:{' '}
                            <GlossaryText
                              text={diff.ruleOutReason ?? ''}
                              terms={caseFile.glossary_terms}
                              onSelectTerm={onSelectTerm}
                            />
                          </span>
                        </>
                      ) : (
                        <>
                          <div>
                            <strong>{rank}.</strong>{' '}
                            <GlossaryText
                              text={diff.condition}
                              terms={caseFile.glossary_terms}
                              onSelectTerm={onSelectTerm}
                            />{' '}
                            {rank === 1 && (
                              <span className="skill-level-pill skill-level-pill--mastered">
                                {soapDraft.confidence === 'firm_call' ? 'Firm call' : 'Top hunch'}
                              </span>
                            )}
                          </div>
                          {diff.howToTest && (
                            <div style={{ fontSize: '0.73rem', color: 'var(--ink-muted)', marginBlockStart: '0.14rem' }}>
                              Test / rule out:{' '}
                              <em>
                                <GlossaryText
                                  text={diff.howToTest}
                                  terms={caseFile.glossary_terms}
                                  onSelectTerm={onSelectTerm}
                                />
                              </em>
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: '0.2rem', flexShrink: 0 }}>
                      {diff.status === 'active' ? (
                        <>
                          {rank !== 1 && (
                            <button
                              type="button"
                              className="btn btn--ghost btn--sm"
                              style={{ padding: '0 0.3rem', minBlockSize: '24px' }}
                              title="Promote to #1"
                              onClick={() => promotePossibility(diff.id)}
                            >
                              <ArrowUp size={12} aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn--ghost btn--sm"
                            style={{ padding: '0 0.35rem', minBlockSize: '24px' }}
                            title="Rule out with reason"
                            onClick={() => {
                              setRulingOutId(diff.id);
                              setRuleOutDraft('');
                            }}
                          >
                            <Strikethrough size={12} aria-hidden="true" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          style={{ padding: '0 0.3rem', minBlockSize: '24px' }}
                          title="Restore hunch"
                          onClick={() => restorePossibility(diff.id)}
                        >
                          <RotateCcw size={12} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {rulingOutId === diff.id && (
                    <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center', marginBlockStart: '0.35rem' }}>
                      <div className="input-with-mic">
                        <input
                          type="text"
                          className="text-input"
                          placeholder="Why is this ruled out?"
                          value={ruleOutDraft}
                          onChange={(e) => setRuleOutDraft(e.target.value)}
                          autoFocus
                        />
                        <DictationMicButton
                          value={ruleOutDraft}
                          onChange={setRuleOutDraft}
                          ariaLabel="Dictate rule-out reason"
                          compact
                        />
                      </div>
                      <button
                        type="button"
                        className="btn btn--sm btn--ochre"
                        onClick={() => confirmRuleOut(diff.id)}
                      >
                        Rule Out
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}

          {activeCount > 0 && (
            <div style={{ display: 'flex', gap: '0.35rem', marginBlockStart: '0.4rem', alignItems: 'center' }}>
              <span style={{ fontSize: '0.73rem', color: 'var(--ink-subtle)' }}>Confidence:</span>
              <button
                type="button"
                className={`btn btn--sm ${soapDraft.confidence === 'hunch' ? 'btn--ochre' : ''}`}
                onClick={() => onChangeSoap((p) => ({ ...p, confidence: 'hunch' }))}
              >
                Hunch
              </button>
              <button
                type="button"
                className={`btn btn--sm ${soapDraft.confidence === 'firm_call' ? 'btn--primary' : ''}`}
                onClick={() => onChangeSoap((p) => ({ ...p, confidence: 'firm_call' }))}
              >
                Firm Call
              </button>
            </div>
          )}
        </section>

        {/* 4. ACTION PLAN (Next Steps) */}
        <section className="notes-section" aria-labelledby="notes-plan-title">
          <div className="notes-section-head">
            <h3 id="notes-plan-title" className="notes-section-title">
              Action Plan
            </h3>
            <span className="notes-section-hint">(Next Steps)</span>
          </div>

          <label htmlFor="action-plan-cat" className="visually-hidden">
            Choose next step approach
          </label>
          <select
            id="action-plan-cat"
            className="select-input"
            style={{ marginBlockEnd: '0.45rem' }}
            value={soapDraft.planCategory}
            onChange={(e) =>
              onChangeSoap((prev) => ({
                ...prev,
                planCategory: e.target.value as PlanCategory | '',
              }))
            }
          >
            <option value="">Choose primary next step…</option>
            <option value="medication">{caseFile.delivery?'Medication':'Medications (Pain Relief + Antibiotic)'}</option>
            {caseFile.delivery && <option value="follow_up">Conservative care and follow-up</option>}
            <option value="watchful_waiting">Watch &amp; Wait (48h Safety-Net Plan)</option>
            <option value="reassurance">Home Comfort &amp; Reassurance</option>
            <option value="referral">Specialist / Urgent Referral</option>
          </select>

          <ul className="ruled-list">
            {caseFile.rx_options.slice(0, 4).map((rx) => {
              const checked = soapDraft.selectedRxIds.includes(rx.id);
              const tag = rx.category==='follow_up'?'[ Care ]':
                rx.id === 'rx_watchful_safety'
                  ? '[ Watch & Wait ]'
                  : rx.id === 'rx_analgesia'
                    ? '[ Comfort ]'
                    : '[ Meds ]';
              return (
                <li key={rx.id}>
                  <label style={{ display: 'flex', gap: '0.42rem', alignItems: 'flex-start', cursor: 'pointer', inlineSize: '100%' }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleRx(rx.id)}
                      style={{ marginBlockStart: '0.2rem' }}
                    />
                    <span>
                      <span className="plan-tag">{tag}</span>{' '}
                      <GlossaryText
                        text={rx.name}
                        terms={caseFile.glossary_terms}
                        onSelectTerm={onSelectTerm}
                      />
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>

          <div style={{ marginBlockStart: '0.75rem' }}>
            <button
              type="button"
              className="btn btn--primary"
              style={{ inlineSize: '100%' }}
              disabled={!readyToFinish}
              onClick={onAttemptFinalize}
            >
              <CheckCircle2 size={15} aria-hidden="true" />
              <span>
                {readyToFinish
                  ? 'Finish Case & View Debrief'
                  : 'Add a Possibility & Action Plan to Finish'}
              </span>
            </button>
          </div>
        </section>
      </div>
    </aside>
  );
};
