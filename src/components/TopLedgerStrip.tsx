import React from 'react';
import { BookOpen, Layers, RotateCcw } from 'lucide-react';
import type { CaseFile } from '../types/rounds';

export type UiStageTier = 1 | 2 | 3;

interface TopLedgerStripProps {
  caseFile: CaseFile;
  uiStage: UiStageTier;
  onChangeUiStage: (stage: UiStageTier) => void;
  minutesUsed: number;
  glossaryCount: number;
  activeRefresherCount: number;
  onOpenGlossary: () => void;
  onOpenSkillTree: () => void;
  onResetCase: () => void;
}

export const TopLedgerStrip: React.FC<TopLedgerStripProps> = ({
  caseFile,
  uiStage,
  onChangeUiStage,
  minutesUsed,
  glossaryCount,
  activeRefresherCount,
  onOpenGlossary,
  onOpenSkillTree,
  onResetCase,
}) => {
  const budgetMax = caseFile.budget.time_minutes;
  const pct = Math.min(100, Math.round((minutesUsed / budgetMax) * 100));
  const overBudget = minutesUsed > budgetMax;
  const isHandoffPreview = uiStage === 3;

  return (
    <header className="top-strip">
      {/* Left: Brand + Case Title + Entry Mode + Stage Disclosure Selector */}
      <div className="top-strip-left">
        <h1 className="brand-mark">The Rounds</h1>
        <span className="strip-divider" aria-hidden="true" />
        <span className="strip-case-title">{caseFile.title}</span>
        <span className={`entry-pill ${isHandoffPreview ? 'entry-pill--handoff' : ''}`}>
          {isHandoffPreview ? 'ICU Handoff' : 'Fresh Intake'}
        </span>
        <label htmlFor="stage-chrome-select" className="visually-hidden">
          Progressive disclosure stage view
        </label>
        <select
          id="stage-chrome-select"
          className="stage-select"
          value={uiStage}
          onChange={(e) => onChangeUiStage(Number(e.target.value) as UiStageTier)}
          title="Switch progressive disclosure tier (Stage 1 default)"
        >
          <option value={1}>Stage 1 · PCP Solo</option>
          <option value={2}>Stage 2 · Urgent Care</option>
          <option value={3}>Stage 3–4 · ER / ICU</option>
        </select>
      </div>

      {/* Center: Soft Visit-Time Bar */}
      <div className="top-strip-center">
        <div
          className={`budget-meter ${overBudget ? 'budget-meter--over' : ''}`}
          role="progressbar"
          aria-label="Soft simulated visit time budget"
          aria-valuenow={minutesUsed}
          aria-valuemin={0}
          aria-valuemax={budgetMax}
          title="Soft simulated visit budget — never a hard countdown timer"
        >
          <div className="budget-track" aria-hidden="true">
            <div className="budget-fill" style={{ inlineSize: `${pct}%` }} />
          </div>
          <span className="budget-label">
            {minutesUsed} / {budgetMax} min
          </span>
        </div>
      </div>

      {/* Right: Pocket Glossary + Skill Tree / Decay Pill (lights up ONLY on refresher) */}
      <div className="top-strip-right">
        <button
          type="button"
          className="btn btn--sm"
          onClick={onOpenGlossary}
        >
          <BookOpen size={14} aria-hidden="true" />
          <span>Glossary ({glossaryCount})</span>
        </button>

        <button
          type="button"
          className={`decay-pill ${activeRefresherCount > 0 ? 'decay-pill--lit' : ''}`}
          onClick={onOpenSkillTree}
          title={
            activeRefresherCount > 0
              ? `${activeRefresherCount} skill node(s) flagged for a quick Attending refresher`
              : 'Open Rounds Map & Skill Tree (no refreshers due)'
          }
        >
          {activeRefresherCount > 0 ? (
            <span className="decay-dot" aria-hidden="true" />
          ) : (
            <Layers size={14} aria-hidden="true" />
          )}
          <span>
            {activeRefresherCount > 0
              ? `Refresher (${activeRefresherCount})`
              : 'Skill Tree'}
          </span>
        </button>

        <button
          type="button"
          className="btn btn--sm btn--ghost"
          onClick={onResetCase}
          aria-label="Reset case to blank fresh intake"
          title="Reset case"
        >
          <RotateCcw size={14} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
};
