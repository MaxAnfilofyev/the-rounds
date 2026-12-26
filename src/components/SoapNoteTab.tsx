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
import { GlossaryText } from './GlossaryText';

interface SoapNoteTabProps {
  caseFile: CaseFile;
  measuredVitals: Record<string, string>;
  findings: ChartFinding[];
  soapDraft: SoapDraft;
  onChangeSoap: (updater: (prev: SoapDraft) => SoapDraft) => void;
  onAttemptFinalize: () => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

const PLAN_CATEGORIES: { value: PlanCategory; label: string }[] = [
  { value: 'medication', label: 'Medication (Targeted Rx + Analgesia)' },
  { value: 'watchful_waiting', label: 'Watchful Waiting + Safety-Net Rx' },
  { value: 'reassurance', label: 'Reassurance & Supportive Care' },
  { value: 'follow_up', label: 'Outpatient Follow-Up' },
  { value: 'referral', label: 'Specialist / Urgent Referral' },
  { value: 'stabilization', label: 'Acute Stabilization' },
];

export const SoapNoteTab: React.FC<SoapNoteTabProps> = ({
  caseFile,
  measuredVitals,
  findings,
  soapDraft,
  onChangeSoap,
  onAttemptFinalize,
  onSelectTerm,
}) => {
  const [selectedCandidate, setSelectedCandidate] = useState(
    caseFile.soap_ground_truth.differentials[0]?.condition ?? '',
  );
  const [customDifferential, setCustomDifferential] = useState('');
  const [rulingOutId, setRulingOutId] = useState<string | null>(null);
  const [ruleOutReasonDraft, setRuleOutReasonDraft] = useState('');

  const addDifferential = (conditionName: string) => {
    const trimmed = conditionName.trim();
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
            id: `diff-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            condition: trimmed,
            status: 'active',
          },
        ],
      };
    });
  };

  const promoteDifferential = (id: string) => {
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
      ruleOutReasonDraft.trim() ||
      'Ruled out based on bedside exam and history findings.';
    onChangeSoap((prev) => ({
      ...prev,
      differentials: prev.differentials.map((d) =>
        d.id === id ? { ...d, status: 'ruled_out', ruleOutReason: reason } : d,
      ),
    }));
    setRulingOutId(null);
    setRuleOutReasonDraft('');
  };

  const restoreDifferential = (id: string) => {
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
      return {
        ...prev,
        selectedRxIds: exists
          ? prev.selectedRxIds.filter((id) => id !== rxId)
          : [...prev.selectedRxIds, rxId],
      };
    });
  };

  const activeDifferentials = soapDraft.differentials.filter(
    (d) => d.status === 'active',
  );
  const readyToSubmit =
    activeDifferentials.length > 0 && Boolean(soapDraft.planCategory);

  return (
    <div className="soap-grid">
      {/* S — Subjective */}
      <section className="soap-card" aria-labelledby="soap-s-title">
        <div className="soap-letter-row">
          <span className="soap-letter" aria-hidden="true">
            S
          </span>
          <div>
            <h2 id="soap-s-title" className="section-heading" style={{ margin: 0 }}>
              Subjective — History &amp; Comms Highlights
            </h2>
          </div>
        </div>

        {soapDraft.subjectivePinned.length === 0 ? (
          <p style={{ margin: '0.2rem 0 0.65rem', fontSize: '0.84rem', color: 'var(--ink-subtle)' }}>
            No clues pinned yet. Open <strong>Comms &amp; People</strong> and click <em>Pin to SOAP (S)</em> on key replies or notes.
          </p>
        ) : (
          <ul className="soap-list" style={{ marginBlockEnd: '0.75rem' }}>
            {soapDraft.subjectivePinned.map((clue) => (
              <li
                key={clue}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <span>
                  <GlossaryText
                    text={clue}
                    terms={caseFile.glossary_terms}
                    onSelectTerm={onSelectTerm}
                  />
                </span>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  aria-label={`Remove pinned clue: ${clue}`}
                  onClick={() =>
                    onChangeSoap((prev) => ({
                      ...prev,
                      subjectivePinned: prev.subjectivePinned.filter((c) => c !== clue),
                    }))
                  }
                >
                  <X size={13} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <label
          htmlFor="soap-subjective-notes"
          style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBlockEnd: '0.3rem' }}
        >
          Brief Subjective Synthesis (optional)
        </label>
        <textarea
          id="soap-subjective-notes"
          className="text-area"
          style={{ minBlockSize: '64px' }}
          placeholder="Summarize onset, laterality, home medications, and relevant negatives..."
          value={soapDraft.subjectiveNotes}
          onChange={(e) =>
            onChangeSoap((prev) => ({ ...prev, subjectiveNotes: e.target.value }))
          }
        />
      </section>

      {/* O — Objective */}
      <section className="soap-card" aria-labelledby="soap-o-title">
        <div className="soap-letter-row">
          <span className="soap-letter" aria-hidden="true">
            O
          </span>
          <h2 id="soap-o-title" className="section-heading" style={{ margin: 0 }}>
            Objective — Measured Vitals &amp; Physical Findings
          </h2>
        </div>

        {Object.keys(measuredVitals).length === 0 && findings.length === 0 ? (
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.85rem', color: 'var(--ochre)' }}>
            Fresh intake chart is still blank. Measure vitals and examine Leo in <strong>Bedside View</strong> to populate Objective evidence.
          </p>
        ) : (
          <div style={{ display: 'grid', gap: '0.6rem' }}>
            {Object.keys(measuredVitals).length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                {Object.entries(measuredVitals).map(([k, v]) => (
                  <span
                    key={k}
                    className={`meta-chip meta-chip--mono ${
                      k === 'temp' ? 'meta-chip--warn' : 'meta-chip--jade'
                    }`}
                  >
                    {k.toUpperCase()}: {v}
                  </span>
                ))}
              </div>
            )}

            {findings.length > 0 && (
              <ul className="soap-list">
                {findings.map((f) => (
                  <li key={`${f.toolId}-${f.measuredAtMin}`}>
                    <strong>{f.label}:</strong>{' '}
                    <GlossaryText
                      text={f.summary}
                      terms={caseFile.glossary_terms}
                      onSelectTerm={onSelectTerm}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* A — Assessment */}
      <section className="soap-card" aria-labelledby="soap-a-title">
        <div className="soap-letter-row">
          <span className="soap-letter" aria-hidden="true">
            A
          </span>
          <h2 id="soap-a-title" className="section-heading" style={{ margin: 0 }}>
            Assessment — Ranked Differential &amp; Tombstone Log
          </h2>
        </div>

        <p style={{ margin: '0 0 0.65rem', fontSize: '0.83rem', color: 'var(--ink-muted)' }}>
          Rank your top 2–3 hypotheses. When evidence disproves a hunch, strike it through with a 1-line reason (Tombstone Pattern) so your reasoning stays visible.
        </p>

        <div className="inline-form-row" style={{ marginBlockStart: 0 }}>
          <label htmlFor="diff-select" className="visually-hidden">
            Select a differential diagnosis candidate
          </label>
          <select
            id="diff-select"
            className="select-input"
            style={{ flex: '1 1 240px' }}
            value={selectedCandidate}
            onChange={(e) => setSelectedCandidate(e.target.value)}
          >
            {caseFile.soap_ground_truth.differentials.map((d) => (
              <option key={d.condition} value={d.condition}>
                {d.condition}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn--sm btn--primary"
            onClick={() => addDifferential(selectedCandidate)}
          >
            <Plus size={14} aria-hidden="true" />
            <span>Add to List</span>
          </button>
        </div>

        <div className="inline-form-row" style={{ marginBlockStart: '0.45rem' }}>
          <label htmlFor="diff-custom" className="visually-hidden">
            Add custom differential diagnosis
          </label>
          <input
            id="diff-custom"
            type="text"
            className="text-input"
            style={{ flex: '1 1 200px' }}
            placeholder="Or type your own working diagnosis..."
            value={customDifferential}
            onChange={(e) => setCustomDifferential(e.target.value)}
          />
          <button
            type="button"
            className="btn btn--sm"
            onClick={() => {
              addDifferential(customDifferential);
              setCustomDifferential('');
            }}
          >
            Add Custom
          </button>
        </div>

        {soapDraft.differentials.length > 0 && (
          <div style={{ display: 'grid', gap: '0.45rem', marginBlockStart: '0.75rem' }}>
            {soapDraft.differentials.map((diff, index) => {
              const activeRank =
                diff.status === 'active'
                  ? soapDraft.differentials
                      .slice(0, index + 1)
                      .filter((d) => d.status === 'active').length
                  : null;

              return (
                <div
                  key={diff.id}
                  className={`differential-item ${
                    diff.status === 'ruled_out' ? 'differential-item--tombstone' : ''
                  }`}
                >
                  <div style={{ flex: '1 1 220px' }}>
                    {diff.status === 'ruled_out' ? (
                      <>
                        <span className="tombstone-title">{diff.condition}</span>
                        <span className="tombstone-reason">
                          Ruled out: {diff.ruleOutReason}
                        </span>
                      </>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="skill-level-pill skill-level-pill--mastered">
                          #{activeRank} {activeRank === 1 ? 'Leading' : 'Differential'}
                        </span>
                        <strong style={{ fontSize: '0.9rem' }}>{diff.condition}</strong>
                      </div>
                    )}

                    {rulingOutId === diff.id && (
                      <div className="inline-form-row" style={{ marginBlockStart: '0.45rem' }}>
                        <input
                          type="text"
                          className="text-input"
                          style={{ flex: '1 1 180px' }}
                          placeholder="1-line clinical reason to rule out..."
                          value={ruleOutReasonDraft}
                          onChange={(e) => setRuleOutReasonDraft(e.target.value)}
                          autoFocus
                        />
                        <button
                          type="button"
                          className="btn btn--sm btn--ochre"
                          onClick={() => confirmRuleOut(diff.id)}
                        >
                          Strike Through
                        </button>
                        <button
                          type="button"
                          className="btn btn--sm"
                          onClick={() => setRulingOutId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {diff.status === 'active' ? (
                      <>
                        {activeRank !== 1 && (
                          <button
                            type="button"
                            className="btn btn--sm"
                            onClick={() => promoteDifferential(diff.id)}
                          >
                            <ArrowUp size={13} aria-hidden="true" />
                            <span>Make #1</span>
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn btn--sm"
                          onClick={() => {
                            setRulingOutId(diff.id);
                            setRuleOutReasonDraft('');
                          }}
                        >
                          <Strikethrough size={13} aria-hidden="true" />
                          <span>Rule Out</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="btn btn--sm"
                        onClick={() => restoreDifferential(diff.id)}
                      >
                        <RotateCcw size={13} aria-hidden="true" />
                        <span>Restore</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Confidence + Single Next Tie-Breaker Test */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '0.75rem',
            marginBlockStart: '0.85rem',
          }}
        >
          <div>
            <span style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBlockEnd: '0.35rem' }}>
              Diagnostic Confidence
            </span>
            <div style={{ display: 'flex', gap: '0.45rem' }}>
              <button
                type="button"
                className={`btn btn--sm ${soapDraft.confidence === 'hunch' ? 'btn--ochre' : ''}`}
                aria-pressed={soapDraft.confidence === 'hunch'}
                onClick={() => onChangeSoap((prev) => ({ ...prev, confidence: 'hunch' }))}
              >
                Working Hunch
              </button>
              <button
                type="button"
                className={`btn btn--sm ${soapDraft.confidence === 'firm_call' ? 'btn--primary' : ''}`}
                aria-pressed={soapDraft.confidence === 'firm_call'}
                onClick={() => onChangeSoap((prev) => ({ ...prev, confidence: 'firm_call' }))}
              >
                Firm Call
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="tie-breaker-select"
              style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBlockEnd: '0.35rem' }}
            >
              Which single test breaks the tie fastest?
            </label>
            <select
              id="tie-breaker-select"
              className="select-input"
              value={soapDraft.tieBreakerTest}
              onChange={(e) =>
                onChangeSoap((prev) => ({ ...prev, tieBreakerTest: e.target.value }))
              }
            >
              <option value="">Select decisive test…</option>
              {caseFile.soap_ground_truth.optimal_next_test_options.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* P — Plan */}
      <section className="soap-card" aria-labelledby="soap-p-title">
        <div className="soap-letter-row">
          <span className="soap-letter" aria-hidden="true">
            P
          </span>
          <h2 id="soap-p-title" className="section-heading" style={{ margin: 0 }}>
            Plan — Actionable Next Step &amp; Safety Net
          </h2>
        </div>

        <label
          htmlFor="plan-category-select"
          style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBlockEnd: '0.3rem' }}
        >
          Primary Disposition Category
        </label>
        <select
          id="plan-category-select"
          className="select-input"
          value={soapDraft.planCategory}
          onChange={(e) =>
            onChangeSoap((prev) => ({
              ...prev,
              planCategory: e.target.value as PlanCategory | '',
            }))
          }
        >
          <option value="">Choose plan category…</option>
          {PLAN_CATEGORIES.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>

        <div className="rx-grid">
          {caseFile.rx_options.map((rx) => {
            const selected = soapDraft.selectedRxIds.includes(rx.id);
            return (
              <label
                key={rx.id}
                className={`rx-option ${selected ? 'rx-option--selected' : ''}`}
              >
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => toggleRx(rx.id)}
                  style={{ marginBlockStart: '0.2rem' }}
                />
                <span>
                  <strong style={{ display: 'block', fontSize: '0.87rem' }}>
                    {rx.name}
                  </strong>
                  <span style={{ fontSize: '0.79rem', color: 'var(--ink-muted)' }}>
                    {rx.detail}
                  </span>
                </span>
              </label>
            );
          })}
        </div>

        <label
          htmlFor="soap-plan-notes"
          style={{
            display: 'block',
            fontSize: '0.8rem',
            fontWeight: 600,
            marginBlock: '0.75rem 0.3rem',
          }}
        >
          Return Precautions &amp; Family Guidance (optional)
        </label>
        <textarea
          id="soap-plan-notes"
          className="text-area"
          style={{ minBlockSize: '64px' }}
          placeholder="e.g., Return sooner if swelling/redness appears behind the ear, fever spikes, or no improvement in 48 hours..."
          value={soapDraft.planNotes}
          onChange={(e) =>
            onChangeSoap((prev) => ({ ...prev, planNotes: e.target.value }))
          }
        />

        <div
          style={{
            marginBlockStart: '1rem',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
            {readyToSubmit
              ? 'Ready to review with Dr. Maya Lin and view the two-panel SVG debrief.'
              : 'Add at least one active diagnosis and pick a Plan category to finalize.'}
          </span>
          <button
            type="button"
            className="btn btn--primary"
            disabled={!readyToSubmit}
            onClick={onAttemptFinalize}
          >
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>Sign SOAP &amp; Open Debrief</span>
          </button>
        </div>
      </section>
    </div>
  );
};
