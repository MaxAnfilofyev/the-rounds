import { Career } from '../clinic/Career';
import { ConceptCheck } from '../clinic/Journal';
import { illustrations, ScienceMap } from './ScienceMap';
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
  onLearn: (concept: string) => void;
  lessonReview: {skill: string; done: boolean; assisted: boolean}[];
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
  lessonReview,
  onLearn,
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
    if (open) {
      setMobileTab(focusScienceConceptId ? 'tutor' : 'debrief');
    }
  }, [open, focusScienceConceptId]);

  const leading = soapDraft.differentials.find((d) => d.status === 'active');
  const ruledOut = soapDraft.differentials.filter((d) => d.status === 'ruled_out');
  const diagnosisMatched = matchesCaseDiagnosis(caseFile.case_id, leading?.condition);


  const selectedRx = caseFile.rx_options.filter((r) =>
    soapDraft.selectedRxIds.includes(r.id),
  );
  const nudge = caseFile.second_opinion_nudge;
  const priority = [nudge.trigger_if_missed_tool, nudge.secondary_missed_tool].filter(Boolean);
  const label = (id: string) => caseFile.tool_mastery_gates.find(g => g.tool_id === id)?.label ?? id;
  const completed = priority.filter(id => findings.some(f => f.toolId === id));
  const timeline = [...findings].reverse().sort((a, b) => a.measuredAtMin - b.measuredAtMin);
  const alternative = caseFile.soap_ground_truth.differentials.find(d => !d.is_primary);
  const choseInappropriateRx = selectedRx.some((r) => !r.appropriate);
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
          <SocraticScienceTutor key={caseFile.case_id} caseFile={caseFile}
            terms={caseFile.glossary_terms}
            scaffolding={scaffolding}
            focusConceptId={focusScienceConceptId}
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
            {completed.length}/{priority.length} priority checks
          </span>
        </div>
        <div className="visit-review">
          <Career player={playerState} id={caseFile.case_id}/>
          <h3>What you did</h3>
          {completed.length > 0 && <p>Checked {completed.map(id => label(id!)).join(' and ')}.</p>}
          <p>Your plan · {selectedRx.map(r => r.name).join(', ') || soapDraft.planCategory}</p>
          {selectedRx.filter(r => r.appropriate).map(r => (
            <p key={r.id}><strong>{r.name} fits this case.</strong> {r.detail}</p>
          ))}
          <h3>What to practice next</h3>
          {missedCriticalTools.length > 0 && <p>Before signing, check {missedCriticalTools.map(label).join(' and ')}. Explain how each result might change your plan.</p>}
          {!diagnosisMatched && <p>Which finding best distinguishes your leading possibility from {caseFile.soap_ground_truth.diagnosis}?</p>}
          {selectedRx.filter(r => !r.appropriate).map(r => (
            <p key={r.id}><strong>Reconsider {r.name}.</strong> {r.detail}</p>
          ))}
          {!selectedRx.length && caseFile.rx_options.length > 0 && <p>You chose a plan category. Specify what you would do for this patient.</p>}
          {alternative && <p>Compare your evidence with <strong>{alternative.condition}</strong>. {alternative.rule_out_reason}</p>}
          {lessonReview.length > 0 && <details>
            <summary>Skills practiced · {lessonReview.filter(l => l.done).length} of {lessonReview.length}</summary>
            {lessonReview.map(l => <p key={l.skill}><strong>{l.skill}</strong> · {l.done
              ? (l.assisted ? 'With step-by-step guidance' : 'Without step-by-step guidance')
              : 'Try next time'}</p>)}
          </details>}
          {open && <ConceptCheck key={caseFile.case_id} id={caseFile.case_id} learn={onLearn} />}
          <h3>Reference plan</h3>
          <GlossaryText text={caseFile.soap_ground_truth.plan.details} terms={caseFile.glossary_terms} onSelectTerm={onSelectTerm} />
          <details>
            <summary>Visit timeline · {timeline.length} recorded findings</summary>
            {timeline.map((f, i) => <p key={i}><strong>{f.measuredAtMin} min · {f.label}</strong> {f.summary}</p>)}
            <p><strong>{minutesUsed} min · Final decision</strong> {leading?.condition} · {selectedRx.map(r => r.name).join(', ') || soapDraft.planCategory}</p>
          </details>
        </div>
      </div>

      {open && illustrations[caseFile.case_id] && <ScienceMap key={caseFile.case_id} file={caseFile} initial={0} />}
      <details>
      <summary>Review the case diagram</summary>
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

      </details>
      <div style={{ marginBlockStart: 16 }}>
        <section className="debrief-box debrief-box--jade" aria-labelledby="known-proved-heading">
          <p className="section-kicker" style={{ color: 'var(--jade)' }}>
            Case guide
          </p>
          <h3 id="known-proved-heading" className="section-heading" style={{ fontSize: '1.05rem' }}>
            Reference findings for this case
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

      </div>

      {/* Optional Zoom Deeper Interactive Science Labs (Dr. Noor is docked persistently in left pane) */}
      {caseFile.case_id === 'pcp_001_otitis' && <DebriefDeepDive
        caseFile={caseFile}
        playerState={playerState}
        scaffolding={scaffolding}
        defaultOpen={initialExpandDeepDive}
        focusConceptId={focusScienceConceptId}
        hideTutor
        onExploreConcepts={onExploreConcepts}
        onSelectTerm={onSelectTerm}
      />}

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
