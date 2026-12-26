import React from 'react';
import { BookOpen, Leaf, Save } from 'lucide-react';
import type { CaseFile } from '../types/rounds';

export type UiStageTier = 1 | 2 | 3;

interface TopLedgerStripProps {
  caseFile: CaseFile;
  uiStage: UiStageTier;
  onChangeUiStage: (stage: UiStageTier) => void;
  minutesUsed: number;
  glossaryCount: number;
  activeRefresherCount: number;
  saveStatusText: string | null;
  onOpenGlossary: () => void;
  onOpenSkillTree: () => void;
  onSaveAndReset: () => void;
}

export const TopLedgerStrip: React.FC<TopLedgerStripProps> = ({
  caseFile,
  uiStage,
  onChangeUiStage,
  minutesUsed,
  glossaryCount,
  activeRefresherCount,
  saveStatusText,
  onOpenGlossary,
  onOpenSkillTree,
  onSaveAndReset,
}) => {
  const budgetMax = caseFile.budget.time_minutes;
  const pct = Math.min(100, Math.round((minutesUsed / budgetMax) * 100));
  const overBudget = minutesUsed > budgetMax;
  const isHandoff = uiStage === 3;

  return (
    <header className="top-strip">
      {/* Left: Game Title + Stage Selector + Patient & Chief Complaint */}
      <div className="top-strip-left">
        <h1 className="brand-headline">The Rounds • Clinical Rotations</h1>
        <div className="top-subline">
          <label htmlFor="stage-tier-select" className="visually-hidden">
            Clinic Stage
          </label>
          <select
            id="stage-tier-select"
            className="stage-select"
            value={uiStage}
            onChange={(e) => onChangeUiStage(Number(e.target.value) as UiStageTier)}
          >
            <option value={1}>Stage 1: Primary Care (Solo)</option>
            <option value={2}>Stage 2: Urgent Care • Junior Clinician</option>
            <option value={3}>Stage 3–4: ER / ICU Shift</option>
          </select>
          <span aria-hidden="true">•</span>
          <strong>{caseFile.patient.name}</strong>
          <span aria-hidden="true">•</span>
          <span>Age {caseFile.patient.age}</span>
          <span aria-hidden="true">•</span>
          <span>Ear Pain &amp; Fever</span>
        </div>
      </div>

      {/* Center: entry_mode Badge + Soft Visit-Time Bar */}
      <div className="top-strip-center">
        <span className={`entry-badge ${isHandoff ? 'entry-badge--handoff' : ''}`}>
          {isHandoff ? 'Prior Workup / Handoff' : 'Fresh Intake'}
        </span>

        <div
          className={`visit-meter ${!overBudget ? 'visit-meter--calm' : ''}`}
          role="progressbar"
          aria-label="Soft simulated visit time"
          aria-valuenow={minutesUsed}
          aria-valuemin={0}
          aria-valuemax={budgetMax}
        >
          <div className="visit-meter-head">
            <span>
              Visit Time: <strong>{String(minutesUsed).padStart(2, '0')} / {budgetMax} min</strong>
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: overBudget ? 'var(--ochre)' : 'var(--ink-subtle)' }}>
              {pct}%
            </span>
          </div>
          <div className="visit-meter-track" aria-hidden="true">
            <div className="visit-meter-fill" style={{ inlineSize: `${pct}%` }} />
          </div>
        </div>
      </div>

      {/* Right: Pocket Glossary + Rounds Map & Skill Tree + Save & Exit */}
      <div className="top-strip-right">
        <button type="button" className="btn btn--sm" onClick={onOpenGlossary}>
          <BookOpen size={13} aria-hidden="true" />
          <span>
            Pocket Glossary ({glossaryCount} {glossaryCount === 1 ? 'word' : 'words'})
          </span>
        </button>

        <button
          type="button"
          className={`btn btn--sm ${activeRefresherCount > 0 ? 'btn--decay-lit' : ''}`}
          onClick={onOpenSkillTree}
        >
          <span>
            {activeRefresherCount > 0
              ? `Skill Tree • ${activeRefresherCount} Refresher`
              : 'Rounds Map & Skill Tree'}
          </span>
          <Leaf size={13} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="btn btn--sm"
          onClick={onSaveAndReset}
          title="Progress auto-saves to localStorage; click to save snapshot & restart fresh"
        >
          <Save size={13} aria-hidden="true" />
          <span>{saveStatusText ?? 'Save & Exit'}</span>
        </button>
      </div>
    </header>
  );
};
