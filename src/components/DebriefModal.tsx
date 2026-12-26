import React from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';
import type {
  CaseFile,
  ChartFinding,
  GlossaryTerm,
  PlayerState,
  SoapDraft,
} from '../types/rounds';
import { matchesOtitisMediaFreeform } from '../lib/clinicalEngine';
import { DebriefDeepDive } from './DebriefDeepDive';
import { DebriefSvgSchematic } from './DebriefSvgSchematic';
import { GlossaryText } from './GlossaryText';
import { ModalDialog } from './ModalDialog';

interface DebriefModalProps {
  open: boolean;
  caseFile: CaseFile;
  playerState: PlayerState;
  findings: ChartFinding[];
  soapDraft: SoapDraft;
  minutesUsed: number;
  missedCriticalTools: string[];
  initialExpandDeepDive?: boolean;
  onClose: () => void;
  onRestartCase: () => void;
  onExploreConcepts: (conceptIds: string[]) => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

export const DebriefModal: React.FC<DebriefModalProps> = ({
  open,
  caseFile,
  playerState,
  findings,
  soapDraft,
  minutesUsed,
  missedCriticalTools,
  initialExpandDeepDive = false,
  onClose,
  onRestartCase,
  onExploreConcepts,
  onSelectTerm,
}) => {
  const leading = soapDraft.differentials.find((d) => d.status === 'active');
  const ruledOut = soapDraft.differentials.filter((d) => d.status === 'ruled_out');
  const diagnosisMatched = matchesOtitisMediaFreeform(leading?.condition);

  const performedIds = new Set(findings.map((f) => f.toolId));
  const selectedRx = caseFile.rx_options.filter((r) =>
    soapDraft.selectedRxIds.includes(r.id),
  );
  const choseInappropriateRx = selectedRx.some((r) => !r.appropriate);

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      wide
      title={`Case Debrief · ${caseFile.soap_ground_truth.diagnosis}`}
      subtitle={`${caseFile.title} · Completed in ${minutesUsed} / ${caseFile.budget.time_minutes} simulated min`}
      footer={
        <>
          <button type="button" className="btn" onClick={onRestartCase}>
            <RotateCcw size={15} aria-hidden="true" />
            <span>Replay Case Fresh</span>
          </button>
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Return to Chart
          </button>
        </>
      }
    >
      {/* Top Clinical Verdict Banner */}
      <div
        className={`debrief-box ${
          diagnosisMatched && missedCriticalTools.length === 0 && !choseInappropriateRx
            ? 'debrief-box--jade'
            : 'debrief-box--ochre'
        }`}
        style={{ marginBlockEnd: '1rem' }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.6rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {diagnosisMatched ? (
              <CheckCircle2 size={20} color="#056854" aria-hidden="true" />
            ) : (
              <AlertTriangle size={20} color="#a04f24" aria-hidden="true" />
            )}
            <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '1.12rem' }}>
              {diagnosisMatched
                ? 'Diagnosis Aligned: Right Acute Otitis Media (AOM)'
                : `Your Leading Call: ${leading?.condition ?? 'None'} · Confirmed: ${caseFile.soap_ground_truth.diagnosis}`}
            </strong>
          </div>
          <span className="meta-chip meta-chip--mono">
            {findings.filter((f) => !f.isWildGoose).length}/
            {caseFile.tool_mastery_gates.length} Core Checks · {minutesUsed}m
          </span>
        </div>

        <p style={{ margin: '0.5rem 0 0', fontSize: '0.9rem' }}>
          <GlossaryText
            text={caseFile.soap_ground_truth.plan.details}
            terms={caseFile.glossary_terms}
            onSelectTerm={onSelectTerm}
          />
        </p>

        {choseInappropriateRx && (
          <p style={{ margin: '0.45rem 0 0', fontSize: '0.85rem', color: 'var(--ochre)', fontWeight: 600 }}>
            Plan note: Topical antibiotic drops or emergent ENT transfer are not indicated for uncomplicated AOM with an intact tympanic membrane.
          </p>
        )}
      </div>

      {/* Two-Panel Deterministic Vector SVG Schematic */}
      <p className="section-kicker">Two-Panel Physiological Comparison</p>
      <h2 className="section-heading" style={{ marginBlockEnd: '0.2rem' }}>
        {caseFile.svg_debrief.title}
      </h2>
      <DebriefSvgSchematic debrief={caseFile.svg_debrief} />

      {/* Known vs. Untested Split */}
      <div className="debrief-split-grid">
        <section className="debrief-box debrief-box--jade" aria-labelledby="known-proved-heading">
          <p className="section-kicker" style={{ color: 'var(--jade)' }}>
            Known vs. Untested Split
          </p>
          <h3 id="known-proved-heading" className="section-heading" style={{ fontSize: '1.05rem' }}>
            What the Chart Already Proved
          </h3>
          <ul className="soap-list">
            {caseFile.debrief_known_vs_untested.known_proved.map((item) => (
              <li key={item}>
                <GlossaryText
                  text={item}
                  terms={caseFile.glossary_terms}
                  onSelectTerm={onSelectTerm}
                />
              </li>
            ))}
          </ul>
        </section>

        <section
          className={`debrief-box ${
            missedCriticalTools.length > 0 ? 'debrief-box--ochre' : ''
          }`}
          aria-labelledby="untested-heading"
        >
          <p
            className="section-kicker"
            style={{
              color:
                missedCriticalTools.length > 0 ? 'var(--ochre)' : 'var(--ink-subtle)',
            }}
          >
            Known vs. Untested Split
          </p>
          <h3 id="untested-heading" className="section-heading" style={{ fontSize: '1.05rem' }}>
            {missedCriticalTools.length > 0
              ? 'The Missing Check (Refresher Flagged)'
              : 'Zero Missed Critical Checks'}
          </h3>

          {missedCriticalTools.length > 0 ? (
            <>
              <p style={{ margin: '0.25rem 0 0.5rem', fontSize: '0.88rem', color: 'var(--ochre)', fontWeight: 600 }}>
                Skipped before signing: {missedCriticalTools.join(', ')}. Dr. Maya Lin added a gentle 1-question refresher flag on{' '}
                <code>{missedCriticalTools[0]}</code>—passing it once restores full autonomy without losing your clinic rank.
              </p>
              <p style={{ margin: 0, fontSize: '0.86rem' }}>
                {caseFile.debrief_known_vs_untested.untested_missing_check}
              </p>
            </>
          ) : (
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem' }}>
              You gathered both the bilateral otoscopic view and Leo&apos;s temperature on a blank fresh-intake chart.{' '}
              {!performedIds.has('vitals_bp')
                ? 'One gentle reminder: measuring weight & BP before prescribing confirms safe pediatric dosing.'
                : 'Your bedside workup had zero unverified red flags.'}
            </p>
          )}
        </section>
      </div>

      {/* Optional Zoom Deeper Interactive Science Labs (Physics + Bio/Chem) */}
      <DebriefDeepDive
        caseFile={caseFile}
        playerState={playerState}
        defaultOpen={initialExpandDeepDive}
        onExploreConcepts={onExploreConcepts}
      />

      {/* Tombstone / Ruled-Out Differential Review */}
      <section className="debrief-box" style={{ marginBlockStart: '1rem' }} aria-labelledby="tombstone-review-heading">
        <p className="section-kicker">Non-Destructive Differential Review</p>
        <h3 id="tombstone-review-heading" className="section-heading" style={{ fontSize: '1.05rem' }}>
          Ruled-Out Mimics &amp; Clinical Reasoning
        </h3>

        {ruledOut.length > 0 && (
          <div style={{ marginBlockEnd: '0.75rem' }}>
            <strong style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
              Your Tombstone Log:
            </strong>
            <ul className="soap-list">
              {ruledOut.map((item) => (
                <li key={item.id}>
                  <span className="tombstone-title">{item.condition}</span> —{' '}
                  <span style={{ fontStyle: 'italic' }}>{item.ruleOutReason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <ul className="soap-list">
          {caseFile.soap_ground_truth.differentials
            .filter((d) => !d.is_primary)
            .map((diff) => (
              <li key={diff.condition}>
                <strong>{diff.condition}:</strong>{' '}
                <GlossaryText
                  text={diff.rule_out_reason}
                  terms={caseFile.glossary_terms}
                  onSelectTerm={onSelectTerm}
                />
              </li>
            ))}
        </ul>
      </section>
    </ModalDialog>
  );
};
