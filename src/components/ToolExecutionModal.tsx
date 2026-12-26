import React, { useState } from 'react';
import { CheckCircle2, RefreshCw, Sparkles } from 'lucide-react';
import type {
  CaseFile,
  GlossaryTerm,
  SkillNodeState,
  ToolMasteryGate,
} from '../types/rounds';
import { evaluateToolRationale } from '../lib/clinicalEngine';
import { GlossaryText } from './GlossaryText';
import { ModalDialog } from './ModalDialog';

interface ToolExecutionModalProps {
  open: boolean;
  caseFile: CaseFile;
  gate: ToolMasteryGate | null;
  skillState: SkillNodeState | undefined;
  alreadyDoneInCase: boolean;
  onClose: () => void;
  onCompleteTool: (result: {
    gate: ToolMasteryGate;
    passedRationale: boolean;
    matchedTerms: string[];
    attendingNote: string;
  }) => void;
  onSelectTerm: (term: GlossaryTerm) => void;
}

export const ToolExecutionModal: React.FC<ToolExecutionModalProps> = ({
  open,
  caseFile,
  gate,
  skillState,
  alreadyDoneInCase,
  onClose,
  onCompleteTool,
  onSelectTerm,
}) => {
  const [rationaleInput, setRationaleInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!gate) return null;

  const needsRefresher = Boolean(skillState?.refresher_reason);
  const effectiveLevel = skillState?.effective_level ?? 1;
  const requiresRationale =
    !alreadyDoneInCase && (effectiveLevel === 2 || needsRefresher);
  const isDelegationMastered = Boolean(skillState?.delegation_unlocked) && !needsRefresher;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();

    if (requiresRationale) {
      const evaluation = evaluateToolRationale(gate, rationaleInput);
      if (!evaluation.passed) {
        setFeedback(evaluation.feedback);
        return;
      }

      setFeedback(null);
      setRationaleInput('');
      onCompleteTool({
        gate,
        passedRationale: true,
        matchedTerms: evaluation.matchedClinicalTerms,
        attendingNote: `${evaluation.feedback} Recorded ${gate.label}: ${gate.finding_summary}.`,
      });
      return;
    }

    setFeedback(null);
    setRationaleInput('');
    onCompleteTool({
      gate,
      passedRationale: true,
      matchedTerms: [],
      attendingNote: alreadyDoneInCase
        ? `Re-checked ${gate.label} on Leo. Findings unchanged: ${gate.finding_summary}.`
        : `${gate.label} recorded (${gate.finding_summary}). ${gate.patient_specific_rationale}`,
    });
  };

  return (
    <ModalDialog
      open={open}
      onClose={() => {
        setFeedback(null);
        onClose();
      }}
      title={gate.label}
      subtitle={
        needsRefresher
          ? 'Clinical Refresher · 1-Question Rationale Restores Autonomy'
          : isDelegationMastered
            ? 'Level 3 Mastered · Autonomous Execution'
            : effectiveLevel === 2
              ? 'Level 2 · Explain-to-Unlock Mastery Gate'
              : 'Level 1 · Guided Bedside Execution'
      }
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="tool-exec-form"
            className="btn btn--primary"
          >
            <CheckCircle2 size={15} aria-hidden="true" />
            <span>
              {alreadyDoneInCase
                ? 'Re-inspect Now'
                : `Perform Check (${gate.time_cost_minutes} sim min)`}
            </span>
          </button>
        </>
      }
    >
      <form id="tool-exec-form" onSubmit={handleConfirm} style={{ display: 'grid', gap: '1rem' }}>
        {needsRefresher && skillState?.refresher_reason && (
          <div className="debrief-box debrief-box--ochre">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, color: 'var(--ochre)' }}>
              <RefreshCw size={15} aria-hidden="true" />
              <span>Attending Refresher Flag</span>
            </div>
            <p style={{ margin: '0.35rem 0 0', fontSize: '0.88rem' }}>
              {skillState.refresher_reason}
            </p>
          </div>
        )}

        <div className="debrief-box">
          <p className="section-kicker" style={{ margin: 0 }}>
            Micro-Step Bedside Placement
          </p>
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.94rem', fontWeight: 500 }}>
            <GlossaryText
              text={gate.placement_micro_step}
              terms={caseFile.glossary_terms}
              onSelectTerm={onSelectTerm}
            />
          </p>
        </div>

        {!requiresRationale ? (
          <div className="debrief-box debrief-box--jade">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, color: 'var(--jade)' }}>
              <Sparkles size={15} aria-hidden="true" />
              <span>
                {alreadyDoneInCase
                  ? 'Already on Chart — Reviewing Bedside Technique'
                  : 'Patient-Specific "Why" (Level 1 Guided)'}
              </span>
            </div>
            <p style={{ margin: '0.35rem 0 0', fontSize: '0.9rem' }}>
              <GlossaryText
                text={gate.patient_specific_rationale}
                terms={caseFile.glossary_terms}
                onSelectTerm={onSelectTerm}
              />
            </p>
            {!alreadyDoneInCase && effectiveLevel === 1 && (
              <p style={{ margin: '0.45rem 0 0', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                Completing this guided check advances <code>{gate.tool_id}</code> to Level 2 (Justify the Check).
              </p>
            )}
          </div>
        ) : (
          <div className="debrief-box">
            <p className="section-kicker" style={{ margin: 0 }}>
              Dr. Maya Lin · Explain-to-Unlock
            </p>
            <label
              htmlFor="tool-rationale-input"
              style={{
                display: 'block',
                margin: '0.35rem 0 0.45rem',
                fontFamily: 'var(--font-serif)',
                fontSize: '1.05rem',
                fontWeight: 600,
              }}
            >
              {gate.level_2_prompt}
            </label>
            <p id="rationale-hint" style={{ margin: '0 0 0.5rem', fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
              Plain English passes! Using terms like{' '}
              <strong>{gate.required_terms.join(', ')}</strong> logs them to your skill node.
            </p>
            <textarea
              id="tool-rationale-input"
              className="text-area"
              aria-describedby="rationale-hint"
              placeholder="Write 1 sentence explaining why this check matters for Leo right now…"
              value={rationaleInput}
              onChange={(e) => setRationaleInput(e.target.value)}
              autoFocus
            />
            {feedback && (
              <p
                role="alert"
                style={{
                  margin: '0.5rem 0 0',
                  fontSize: '0.84rem',
                  color: 'var(--ochre)',
                  fontWeight: 600,
                }}
              >
                {feedback}
              </p>
            )}
          </div>
        )}
      </form>
    </ModalDialog>
  );
};
