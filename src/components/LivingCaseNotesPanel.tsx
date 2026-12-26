import React, { useState } from 'react';
import {
  ArrowUp,
  CheckCircle2,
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

const PLAIN_POSSIBILITIES = [
  {
    value: 'Right Acute Otitis Media (AOM)',
    label: 'Ear Infection (Acute Otitis Media)',
  },
  {
    value: "Otitis Externa (Swimmer's Ear)",
    label: "Swimmer's Ear (Otitis Externa)",
  },
  {
    value: 'Viral URI / Eustachian Tube Dysfunction',
    label: 'Blocked Ear Tube from Recent Cold',
  },
  {
    value: 'Acute Mastoiditis',
    label: 'Bone Infection Behind Ear (Mastoiditis)',
  },
  {
    value: 'Streptococcal Pharyngitis / Pneumonia',
    label: 'Strep Throat or Lung Infection',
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
  const [selectedPossibility, setSelectedPossibility] = useState(
    PLAIN_POSSIBILITIES[0].value,
  );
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

  const handleAddPossibility = () => {
    onChangeSoap((prev) => {
      if (prev.differentials.some((d) => d.condition === selectedPossibility)) {
        return prev;
      }
      return {
        ...prev,
        differentials: [
          ...prev.differentials,
          {
            id: `diff-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            condition: selectedPossibility,
            status: 'active',
          },
        ],
      };
    });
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
      ruleOutDraft.trim() || 'Ruled out by clear outer canal & bedside exam.';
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
          (rxId === 'rx_watchful_safety' ? 'watchful_waiting' : 'medication'),
        selectedRxIds: nextIds,
      };
    });
  };

  const activeCount = soapDraft.differentials.filter(
    (d) => d.status === 'active',
  ).length;
  const readyToFinish = activeCount > 0 && Boolean(soapDraft.planCategory);

  const displayName = (cond: string) =>
    PLAIN_POSSIBILITIES.find((p) => p.value === cond)?.label ?? cond;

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
        {/* Optional Patient Identity Block — appears whenever any arrival demographic starts unknown */}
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
                  <span className={`vital-inline-val ${patientIdentity.nameKnown ? 'vital-inline-val--normal' : 'vital-inline-val--blank'}`}>
                    {patientIdentity.nameDisplay}
                  </span>
                </div>
              </li>
              <li>
                <div className="vital-inline-row">
                  <span>• Age &amp; Sex</span>
                  <span className={`vital-inline-val ${patientIdentity.ageKnown && patientIdentity.sexKnown ? 'vital-inline-val--normal' : 'vital-inline-val--blank'}`}>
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
                Click [+ Add Clue] in chats or notes to log the story here.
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
                    aria-label={`Remove clue: ${clue}`}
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
              style={{ display: 'flex', gap: '0.35rem', marginBlockStart: '0.4rem' }}
            >
              <input
                type="text"
                className="text-input"
                placeholder="Type an observation…"
                value={customClue}
                onChange={(e) => setCustomClue(e.target.value)}
                autoFocus
              />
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
              <span>Add Observation</span>
            </button>
          )}
        </section>

        {/* 2. CHECKS & FINDINGS — "Check needed" prompts are training wheels that fade out! */}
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
            {/* Temperature row: always show if measured; show prompt ONLY when full training wheels */}
            {(measuredVitals.temp || scaffolding.vitalPromptMode === 'full') && (
              <li>
                <div className="vital-inline-row">
                  <span>• Temperature</span>
                  <span
                    className={`vital-inline-val ${
                      measuredVitals.temp
                        ? 'vital-inline-val--abnormal'
                        : 'vital-inline-val--blank'
                    }`}
                  >
                    {measuredVitals.temp
                      ? `${measuredVitals.temp} · Fever`
                      : '-- (Check needed)'}
                  </span>
                </div>
              </li>
            )}

            {/* HR & RR row */}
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

            {/* BP & Weight row */}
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

            {/* Stage 2 / Minimal training wheels: single subtle reminder only if nothing measured yet */}
            {scaffolding.vitalPromptMode === 'minimal' &&
              (!measuredVitals.temp || !measuredVitals.bp) && (
                <li style={{ color: 'var(--ink-subtle)', fontStyle: 'italic' }}>
                  • Baseline vital signs still incomplete — choose which checks fit this visit.
                </li>
              )}

            {/* Stage 3-4 / Zero training wheels: pure blank clinician sheet */}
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

        {/* 3. COMPETING POSSIBILITIES (Ranked Hunches + Struck-Through Ruled-Out Log) */}
        <section className="notes-section" aria-labelledby="notes-possibilities-title">
          <div className="notes-section-head">
            <h3 id="notes-possibilities-title" className="notes-section-title">
              Competing Possibilities
            </h3>
            <span className="notes-section-hint">(What could this be?)</span>
          </div>

          <div style={{ display: 'flex', gap: '0.35rem', marginBlockEnd: '0.45rem' }}>
            <label htmlFor="possibility-select" className="visually-hidden">
              Add a competing possibility
            </label>
            <select
              id="possibility-select"
              className="select-input"
              value={selectedPossibility}
              onChange={(e) => setSelectedPossibility(e.target.value)}
            >
              {PLAIN_POSSIBILITIES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="btn btn--sm btn--primary"
              onClick={handleAddPossibility}
            >
              Add
            </button>
          </div>

          {soapDraft.differentials.length === 0 ? (
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.79rem', color: 'var(--ink-subtle)', fontStyle: 'italic' }}>
              Add your top 2–3 hunches here; strike through mimics as you rule them out.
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
                            {displayName(diff.condition)}
                          </span>
                          <span className="tombstone-reason">
                            Ruled out: {diff.ruleOutReason}
                          </span>
                        </>
                      ) : (
                        <span>
                          <strong>{rank}.</strong> {displayName(diff.condition)}{' '}
                          {rank === 1 && (
                            <span className="skill-level-pill skill-level-pill--mastered">
                              {soapDraft.confidence === 'firm_call' ? 'Firm call' : 'Top hunch'}
                            </span>
                          )}
                        </span>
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
                    <div style={{ display: 'flex', gap: '0.3rem', marginBlockStart: '0.35rem' }}>
                      <input
                        type="text"
                        className="text-input"
                        placeholder="1-line reason to rule out…"
                        value={ruleOutDraft}
                        onChange={(e) => setRuleOutDraft(e.target.value)}
                        autoFocus
                      />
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
            <option value="medication">Medications (Pain Relief + Antibiotic)</option>
            <option value="watchful_waiting">Watch &amp; Wait (48h Safety-Net Plan)</option>
            <option value="reassurance">Home Comfort &amp; Reassurance</option>
            <option value="referral">Specialist / Urgent Referral</option>
          </select>

          <ul className="ruled-list">
            {caseFile.rx_options.slice(0, 4).map((rx) => {
              const checked = soapDraft.selectedRxIds.includes(rx.id);
              const tag =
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
                      <span className="plan-tag">{tag}</span> {rx.name}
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
                  ? 'Finish Case & View SVG Debrief'
                  : 'Add a Possibility & Action Plan to Finish'}
              </span>
            </button>
          </div>
        </section>
      </div>
    </aside>
  );
};
