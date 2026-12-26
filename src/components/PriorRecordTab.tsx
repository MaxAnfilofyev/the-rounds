import React from 'react';
import { AlertTriangle, TrendingUp } from 'lucide-react';
import type { CaseFile, GlossaryTerm } from '../types/rounds';
import { GlossaryText } from './GlossaryText';

interface PriorRecordTabProps {
  caseFile: CaseFile;
  measuredVitals: Record<string, string>;
  onSelectTerm: (term: GlossaryTerm) => void;
}

export const PriorRecordTab: React.FC<PriorRecordTabProps> = ({
  caseFile,
  measuredVitals,
  onSelectTerm,
}) => {
  const handoff = caseFile.delegated_handoffs[0];

  return (
    <div style={{ display: 'grid', gap: '0.95rem' }}>
      <div>
        <p className="section-kicker">Stage 3–4 · Longitudinal History &amp; Handoff Audit</p>
        <h2 className="section-heading">Prior Record, Vital Trends &amp; Interventions Tried</h2>
        <p className="section-lead">
          In ER/ICU handoffs, the challenge shifts from gathering baseline info to spotting trajectories, auditing incomplete handoffs, and avoiding repeated failed treatments.
        </p>
      </div>

      {/* Historical Vitals Trajectory */}
      <section className="soap-card" aria-labelledby="trend-table-title">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <TrendingUp size={16} color="#056854" aria-hidden="true" />
          <h3 id="trend-table-title" className="section-heading" style={{ margin: 0, fontSize: '1.02rem' }}>
            Longitudinal Vitals &amp; Symptom Trajectory
          </h3>
        </div>
        <table className="trend-table">
          <caption className="visually-hidden">
            Prior home and clinic vitals timeline for Leo Alvarez
          </caption>
          <thead>
            <tr>
              <th scope="col">Timepoint</th>
              <th scope="col">Temp</th>
              <th scope="col">HR</th>
              <th scope="col">Pain / Status</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Day -1 · 21:00 (Home)</td>
              <td>Warm to touch</td>
              <td>—</td>
              <td>Tugging right ear; restless</td>
            </tr>
            <tr>
              <td>Today · 05:00 (Home)</td>
              <td>~39.0 °C est.</td>
              <td>—</td>
              <td>Woke crying; ibuprofen given</td>
            </tr>
            <tr>
              <td>Today · 08:42 (Triage)</td>
              <td style={{ color: 'var(--ochre)', fontWeight: 700 }}>Battery dead (Blank)</td>
              <td>—</td>
              <td>Side &amp; home meds unrecorded</td>
            </tr>
            <tr>
              <td><strong>Now (Room 2)</strong></td>
              <td style={{ color: measuredVitals.temp ? 'var(--ochre)' : 'var(--ink-subtle)', fontWeight: 700 }}>
                {measuredVitals.temp ?? 'Not measured yet'}
              </td>
              <td>{measuredVitals.hr ?? '—'}</td>
              <td>Alert; guarding right ear</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* What You've Already Tried */}
      <section className="soap-card" aria-labelledby="prior-tried-title">
        <h3 id="prior-tried-title" className="section-heading" style={{ fontSize: '1.02rem' }}>
          What Has Already Been Tried
        </h3>
        <div className="tool-list">
          <div className="tool-row">
            <div className="tool-meta">
              <span className="tool-name">Children&apos;s Ibuprofen (Home · 05:00 a.m.)</span>
              <span className="tool-sub">
                Partially blunted fever &amp; pain for ~4 hours; pyrexia (38.6 °C) breaking back through.
              </span>
            </div>
            <span className="skill-level-pill skill-level-pill--refresher">helped_briefly</span>
          </div>
          <div className="tool-row">
            <div className="tool-meta">
              <span className="tool-name">Topical Ear Drops</span>
              <span className="tool-sub">
                Not used at home (safe choice—membrane intactness unverified prior to exam).
              </span>
            </div>
            <span className="skill-level-pill">not_attempted</span>
          </div>
        </div>
      </section>

      {/* Delegated Handoff Reliability Audit */}
      {handoff && (
        <section className="debrief-box debrief-box--ochre" aria-labelledby="handoff-audit-title">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--ochre)', fontWeight: 700 }}>
            <AlertTriangle size={16} aria-hidden="true" />
            <h3 id="handoff-audit-title" style={{ margin: 0, fontSize: '0.96rem' }}>
              Trust-But-Verify Handoff Audit · {handoff.role}
            </h3>
          </div>
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.86rem' }}>
            <GlossaryText
              text={handoff.summary_note}
              terms={caseFile.glossary_terms}
              onSelectTerm={onSelectTerm}
            />
          </p>
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
            Reliability tag: <code>{handoff.reliability}</code> · Potential flaw:{' '}
            <code>{handoff.flaw_type ?? 'none'}</code>
          </p>
        </section>
      )}
    </div>
  );
};
