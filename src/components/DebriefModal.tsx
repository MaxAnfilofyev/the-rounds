import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Maximize2,
  MessageCircleQuestion,
  RotateCcw,
} from 'lucide-react';
import type {
  CaseFile,
  ChartFinding,
  ConceptDepth,
  GlossaryTerm,
  PlayerState,
  SoapDraft,
} from '../types/rounds';
import type { ScaffoldingProfile } from '../lib/scaffolding';
import { matchesCaseDiagnosis } from '../lib/clinicalEngine';
import { CASE_SHORT_LABELS, getNextPlayableCaseId } from '../data/caseRegistry';
import { resolveCaseMediaUrl } from '../lib/mediaRegistry';
import type { LightboxImagePayload } from './ImageLightbox';
import { DebriefDeepDive } from './DebriefDeepDive';
import { DebriefSvgSchematic } from './DebriefSvgSchematic';
import { GlossaryText } from './GlossaryText';
import { ModalDialog } from './ModalDialog';
import { SocraticScienceTutor } from './SocraticScienceTutor';

interface DebriefModalProps {
  open: boolean;
  caseFile: CaseFile;
  playerState: PlayerState;
  scaffolding: ScaffoldingProfile;
  findings: ChartFinding[];
  soapDraft: SoapDraft;
  minutesUsed: number;
  missedCriticalTools: string[];
  initialExpandDeepDive?: boolean;
  focusScienceConceptId?: string | null;
  onClose: () => void;
  onRestartCase: () => void;
  onSelectCase?: (caseId: string) => void;
  onExploreConcepts: (conceptIds: string[], depth?: ConceptDepth) => void;
  onOpenLightbox: (payload: LightboxImagePayload) => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

export const DebriefModal: React.FC<DebriefModalProps> = ({
  open,
  caseFile,
  playerState,
  scaffolding,
  findings,
  soapDraft,
  minutesUsed,
  missedCriticalTools,
  initialExpandDeepDive = false,
  focusScienceConceptId = null,
  onClose,
  onRestartCase,
  onSelectCase,
  onExploreConcepts,
  onOpenLightbox,
  onSelectTerm,
}) => {
  const [diagramMode, setDiagramMode] = useState<'plate' | 'schematic'>('plate');
  const [mobileTab, setMobileTab] = useState<'debrief' | 'tutor'>(() =>
    focusScienceConceptId ? 'tutor' : 'debrief',
  );
  const plateSrc = resolveCaseMediaUrl(caseFile.svg_debrief.illustration_image);
  const nextCaseId = getNextPlayableCaseId(caseFile.case_id);

  useEffect(() => {
    if (open && focusScienceConceptId) {
      setMobileTab('tutor');
    }
  }, [open, focusScienceConceptId]);

  const leading = soapDraft.differentials.find((d) => d.status === 'active');
  const ruledOut = soapDraft.differentials.filter((d) => d.status === 'ruled_out');
  const diagnosisMatched = matchesCaseDiagnosis(caseFile.case_id, leading?.condition);

  const performedIds = new Set(findings.map((f) => f.toolId));
  const selectedRx = caseFile.rx_options.filter((r) =>
    soapDraft.selectedRxIds.includes(r.id),
  );
  const choseInappropriateRx = selectedRx.some((r) => !r.appropriate);
  const caseContextSummary = `${caseFile.title}: ${caseFile.patient.age}-year-old${
    caseFile.patient.sex_gender ? ` ${caseFile.patient.sex_gender}` : ''
  }, chief complaint "${caseFile.patient.chief_complaint}". Diagnosis: ${
    caseFile.soap_ground_truth.diagnosis
  }. Temp: ${caseFile.patient.vitals.Temp ?? 'n/a'}.`;

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      fullscreen
      title={`Case Debrief · ${caseFile.soap_ground_truth.diagnosis}`}
      subtitle={`${caseFile.title} · Completed in ${minutesUsed} / ${caseFile.budget.time_minutes} simulated min`}
      footer={
        <>
          <button type="button" className="btn" onClick={onRestartCase}>
            <RotateCcw size={15} aria-hidden="true" />
            <span>Replay Case Fresh</span>
          </button>
          <button type="button" className="btn" onClick={onClose}>
            Return to Chart
          </button>
          {nextCaseId && onSelectCase && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => onSelectCase(nextCaseId)}
            >
              <span>Next: {CASE_SHORT_LABELS[nextCaseId] ?? 'Next Case'}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          )}
        </>
      }
    >
      <div className="debrief-mobile-tabs" role="tablist" aria-label="Case debrief views">
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'debrief'}
          className={`btn btn--sm ${mobileTab === 'debrief' ? 'btn--primary' : ''}`}
          onClick={() => setMobileTab('debrief')}
        >
          Debrief &amp; Science
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'tutor'}
          className={`btn btn--sm ${mobileTab === 'tutor' ? 'btn--primary' : ''}`}
          onClick={() => setMobileTab('tutor')}
        >
          <MessageCircleQuestion size={13} aria-hidden="true" />
          <span>Dr. Noor · Tutor</span>
        </button>
      </div>

      <div className="debrief-split-workspace">
        <aside
          className={`debrief-tutor-pane${
            mobileTab === 'tutor' ? '' : ' debrief-pane--mobile-hidden'
          }`}
          aria-label="Persistent science tutor conversation"
        >
          <SocraticScienceTutor
            terms={caseFile.glossary_terms}
            scaffolding={scaffolding}
            focusConceptId={focusScienceConceptId}
            caseContext={caseContextSummary}
            onSelectTerm={onSelectTerm}
            onRecordScienceConcepts={(conceptIds, depth) =>
              onExploreConcepts(conceptIds, depth)
            }
          />
        </aside>

        <div
          className={`debrief-content-pane${
            mobileTab === 'debrief' ? '' : ' debrief-pane--mobile-hidden'
          }`}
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
              <GlossaryText
                text={
                  diagnosisMatched
                    ? `Diagnosis Aligned: ${caseFile.soap_ground_truth.diagnosis}`
                    : `Your Leading Call: ${leading?.condition ?? 'None'} · Confirmed: ${caseFile.soap_ground_truth.diagnosis}`
                }
                terms={caseFile.glossary_terms}
                onSelectTerm={onSelectTerm}
              />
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
            <GlossaryText
              text="Plan note: Topical antibiotic drops or emergent ENT transfer are not indicated for uncomplicated AOM with an intact tympanic membrane."
              terms={caseFile.glossary_terms}
              onSelectTerm={onSelectTerm}
            />
          </p>
        )}
      </div>

      {/* Annotated Anatomical Cutaway Plate (with optional Step-by-Step Schematic toggle) */}
      <div className="debrief-visual-header">
        <div>
          <p className="section-kicker" style={{ margin: 0 }}>
            Comparative Anatomical Cutaway Plate
          </p>
          <h2 className="section-heading" style={{ margin: '0.1rem 0 0' }}>
            {caseFile.svg_debrief.title}
          </h2>
        </div>

        {plateSrc && (
          <div className="deep-dive-toggle-group" role="group" aria-label="Anatomy visual format">
            <button
              type="button"
              className={`btn btn--sm ${diagramMode === 'plate' ? 'btn--primary' : ''}`}
              aria-pressed={diagramMode === 'plate'}
              onClick={() => setDiagramMode('plate')}
            >
              Anatomical Plate
            </button>
            <button
              type="button"
              className={`btn btn--sm ${diagramMode === 'schematic' ? 'btn--primary' : ''}`}
              aria-pressed={diagramMode === 'schematic'}
              onClick={() => setDiagramMode('schematic')}
            >
              Flow Schematic
            </button>
          </div>
        )}
      </div>

      {plateSrc && diagramMode === 'plate' ? (
        <figure className="debrief-plate-figure">
          <button
            type="button"
            className="debrief-plate-zoom-btn"
            onClick={() =>
              onOpenLightbox({
                src: plateSrc,
                alt: caseFile.svg_debrief.illustration_alt ?? caseFile.svg_debrief.title,
                title: caseFile.svg_debrief.title,
                caption: caseFile.svg_debrief.caption,
              })
            }
            aria-label={`Inspect ${caseFile.svg_debrief.title} anatomical plate full screen`}
          >
            <img
              src={plateSrc}
              alt={caseFile.svg_debrief.illustration_alt ?? caseFile.svg_debrief.title}
              className="debrief-plate-img"
            />
            <span className="debrief-plate-zoom-pill">
              <Maximize2 size={12} aria-hidden="true" />
              <span>Click to Zoom Plate</span>
            </span>
          </button>
          <figcaption className="debrief-plate-caption">
            {caseFile.svg_debrief.caption}
          </figcaption>
        </figure>
      ) : (
        <DebriefSvgSchematic debrief={caseFile.svg_debrief} />
      )}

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
                Skipped before signing: {missedCriticalTools.join(', ')}. Dr. Chen added a gentle 1-question refresher flag on{' '}
                <code>{missedCriticalTools[0]}</code>—passing it once refreshes the skill for future rounds.
              </p>
              <p style={{ margin: 0, fontSize: '0.86rem' }}>
                <GlossaryText
                  text={caseFile.debrief_known_vs_untested.untested_missing_check}
                  terms={caseFile.glossary_terms}
                  onSelectTerm={onSelectTerm}
                />
              </p>
            </>
          ) : (
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem' }}>
              You gathered both the bilateral ear exam and Leo&apos;s temperature on a blank fresh-intake chart.{' '}
              {!performedIds.has('vitals_bp')
                ? 'One gentle reminder: measuring weight & BP before prescribing confirms safe pediatric dosing.'
                : 'Your bedside workup had zero unverified red flags.'}
            </p>
          )}
        </section>
      </div>

      {/* Optional Zoom Deeper Interactive Science Labs (Dr. Noor is docked persistently in left pane) */}
      <DebriefDeepDive
        caseFile={caseFile}
        playerState={playerState}
        scaffolding={scaffolding}
        defaultOpen={initialExpandDeepDive}
        focusConceptId={focusScienceConceptId}
        hideTutor
        onExploreConcepts={onExploreConcepts}
        onSelectTerm={onSelectTerm}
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
                  <span className="tombstone-title">
                    <GlossaryText
                      text={item.condition}
                      terms={caseFile.glossary_terms}
                      onSelectTerm={onSelectTerm}
                    />
                  </span>{' '}
                  —{' '}
                  <span style={{ fontStyle: 'italic' }}>
                    <GlossaryText
                      text={item.ruleOutReason ?? ''}
                      terms={caseFile.glossary_terms}
                      onSelectTerm={onSelectTerm}
                    />
                  </span>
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
                <strong>
                  <GlossaryText
                    text={diff.condition}
                    terms={caseFile.glossary_terms}
                    onSelectTerm={onSelectTerm}
                  />
                  :
                </strong>{' '}
                <GlossaryText
                  text={diff.rule_out_reason}
                  terms={caseFile.glossary_terms}
                  onSelectTerm={onSelectTerm}
                />
              </li>
            ))}
        </ul>
      </section>
        </div>
      </div>
    </ModalDialog>
  );
};
