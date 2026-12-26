import React, { useState } from 'react';
import { ChevronDown, Leaf, LogIn, LogOut, Save, Sparkles } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { CaseFile } from '../types/rounds';
import type { AiConfigStatus } from '../lib/aiChatClient';

export type UiStageTier = 1 | 2 | 3;

export interface VisiblePatientIdentity {
  nameKnown: boolean;
  ageKnown: boolean;
  sexKnown: boolean;
  complaintKnown: boolean;
  nameDisplay: string;
  ageDisplay: string;
  sexDisplay: string;
  complaintDisplay: string;
}

interface TopLedgerStripProps {
  caseFile: CaseFile;
  uiStage: UiStageTier;
  onChangeUiStage: (stage: UiStageTier) => void;
  patientIdentity: VisiblePatientIdentity;
  minutesUsed: number;
  activeRefresherCount: number;
  saveStatusText: string | null;
  user: User | null;
  aiConfig: AiConfigStatus;
  onSignIn: () => void;
  onSignOut: () => void;
  onOpenAiSettings: () => void;
  onOpenSkillTree: () => void;
  onSaveAndReset: () => void;
}

export const TopLedgerStrip: React.FC<TopLedgerStripProps> = ({
  caseFile,
  uiStage,
  onChangeUiStage,
  patientIdentity,
  minutesUsed,
  activeRefresherCount,
  saveStatusText,
  user,
  aiConfig,
  onSignIn,
  onSignOut,
  onOpenAiSettings,
  onOpenSkillTree,
  onSaveAndReset,
}) => {
  const [mobileMetaOpen, setMobileMetaOpen] = useState(false);

  const budgetMax = caseFile.budget.time_minutes;
  const pct = Math.min(100, Math.round((minutesUsed / budgetMax) * 100));
  const overBudget = minutesUsed > budgetMax;
  const isHandoff = uiStage === 3;
  const aiActive = aiConfig.provider !== 'offline' && aiConfig.hasApiKey;
  const userInitial = (user?.displayName || user?.email || 'M').charAt(0).toUpperCase();

  return (
    <header className="top-strip">
      {/* Compact Single-Row Mobile Bar (<= 900px) */}
      <div className="mobile-top-row">
        <button
          type="button"
          className="mobile-case-summary-btn"
          aria-expanded={mobileMetaOpen}
          aria-controls="mobile-case-drawer"
          onClick={() => setMobileMetaOpen((prev) => !prev)}
        >
          <span className="mobile-case-title-line">
            <strong
              className="mobile-patient-name"
              style={!patientIdentity.nameKnown ? { color: 'var(--ochre)' } : undefined}
            >
              {patientIdentity.nameDisplay}
            </strong>
            <span className="mobile-time-pill" data-over={overBudget ? 'true' : 'false'}>
              {String(minutesUsed).padStart(2, '0')}/{budgetMax}m
            </span>
          </span>
          <span className="mobile-case-subline">
            <span>
              S{uiStage} · {patientIdentity.ageDisplay} · {patientIdentity.complaintDisplay}
            </span>
            <ChevronDown
              size={13}
              aria-hidden="true"
              className={`mobile-chevron ${mobileMetaOpen ? 'mobile-chevron--open' : ''}`}
            />
          </span>
        </button>

        <div className="mobile-top-actions">
          <button
            type="button"
            className={`mobile-icon-btn ${aiActive ? 'mobile-icon-btn--jade' : ''}`}
            onClick={onOpenAiSettings}
            aria-label={aiActive ? `Conversation AI (${aiConfig.provider})` : 'Conversation AI Settings'}
          >
            <Sparkles size={16} aria-hidden="true" />
          </button>

          <button
            type="button"
            className={`mobile-icon-btn ${activeRefresherCount > 0 ? 'mobile-icon-btn--alert' : ''}`}
            onClick={onOpenSkillTree}
            aria-label={
              activeRefresherCount > 0
                ? `Rounds Map & Skill Tree (${activeRefresherCount} refresher due)`
                : 'Rounds Map & Skill Tree'
            }
          >
            <Leaf size={17} aria-hidden="true" />
            {activeRefresherCount > 0 && (
              <span className="mobile-alert-dot" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Ultra-slim 3px visit progress hairline along bottom of mobile header */}
        <div className="mobile-top-progress" aria-hidden="true">
          <div
            className={`mobile-top-progress-fill ${overBudget ? 'mobile-top-progress-fill--over' : ''}`}
            style={{ inlineSize: `${pct}%` }}
          />
        </div>
      </div>

      {/* Expandable Mobile Case Controls Drawer (only when tapped on mobile) */}
      {mobileMetaOpen && (
        <div id="mobile-case-drawer" className="mobile-case-drawer">
          <div className="mobile-case-drawer-row">
            <label htmlFor="mobile-stage-select" className="mobile-drawer-label">
              Clinic Stage
            </label>
            <select
              id="mobile-stage-select"
              className="stage-select mobile-stage-select"
              value={uiStage}
              onChange={(e) => {
                onChangeUiStage(Number(e.target.value) as UiStageTier);
                setMobileMetaOpen(false);
              }}
            >
              <option value={1}>Stage 1: Primary Care (Solo)</option>
              <option value={2}>Stage 2: Urgent Care • Junior Clinician</option>
              <option value={3}>Stage 3–4: ER / ICU (Unknown Intake)</option>
            </select>
          </div>
          <div className="mobile-case-drawer-footer">
            <span className={`entry-badge ${isHandoff ? 'entry-badge--handoff' : ''}`}>
              {isHandoff ? 'Prior Workup / Handoff' : 'Fresh Intake'}
            </span>
            <button
              type="button"
              className="btn btn--sm"
              onClick={onSaveAndReset}
            >
              <Save size={13} aria-hidden="true" />
              <span>{saveStatusText ?? 'Save Progress'}</span>
            </button>
          </div>
          <div className="mobile-case-drawer-footer" style={{ paddingBlockStart: '0.35rem' }}>
            {user ? (
              <>
                <span className="account-chip-text">
                  {user.displayName || user.email}
                </span>
                <button type="button" className="btn btn--sm" onClick={onSignOut}>
                  <LogOut size={13} aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn--primary btn--sm"
                style={{ inlineSize: '100%', justifyContent: 'center' }}
                onClick={() => {
                  setMobileMetaOpen(false);
                  onSignIn();
                }}
              >
                <LogIn size={13} aria-hidden="true" />
                <span>Sign in with Google</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Desktop Full Context Bar (> 900px) */}
      <div className="desktop-top-row">
        {/* Left: Game Title + Stage Selector + Variable Case-Start Patient Identity */}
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
              <option value={3}>Stage 3–4: ER / ICU (Unknown Intake)</option>
            </select>
            <span aria-hidden="true">•</span>
            <strong style={!patientIdentity.nameKnown ? { color: 'var(--ochre)' } : undefined}>
              {patientIdentity.nameDisplay}
            </strong>
            <span aria-hidden="true">•</span>
            <span style={!patientIdentity.ageKnown ? { color: 'var(--ochre)', fontWeight: 600 } : undefined}>
              {patientIdentity.ageDisplay}
            </span>
            <span aria-hidden="true">•</span>
            <span>{patientIdentity.complaintDisplay}</span>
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
                Visit Time:{' '}
                <strong>
                  {String(minutesUsed).padStart(2, '0')} / {budgetMax} min
                </strong>
              </span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.68rem',
                  color: overBudget ? 'var(--ochre)' : 'var(--ink-subtle)',
                }}
              >
                {pct}%
              </span>
            </div>
            <div className="visit-meter-track" aria-hidden="true">
              <div className="visit-meter-fill" style={{ inlineSize: `${pct}%` }} />
            </div>
          </div>
        </div>

        {/* Right: Rounds Map + AI Settings + Google Account + Save */}
        <div className="top-strip-right">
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
            className={`btn btn--sm ${aiActive ? 'btn--jade-outline' : ''}`}
            onClick={onOpenAiSettings}
            title="Configure Gemini or OpenAI API key for free-flowing conversations"
          >
            <Sparkles size={13} aria-hidden="true" />
            <span>{aiActive ? `AI · ${aiConfig.provider === 'gemini' ? 'Gemini' : 'OpenAI'}` : 'AI Settings'}</span>
          </button>

          <button
            type="button"
            className="btn btn--sm"
            onClick={onSaveAndReset}
            title="Save progress to your account"
          >
            <Save size={13} aria-hidden="true" />
            <span>{saveStatusText ?? 'Save'}</span>
          </button>

          {user ? (
            <button
              type="button"
              className="account-pill-btn"
              onClick={onSignOut}
              title={`Signed in as ${user.email ?? user.displayName ?? 'Google user'} — click to sign out`}
            >
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt=""
                  className="account-avatar-img"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="account-avatar-fallback" aria-hidden="true">
                  {userInitial}
                </span>
              )}
              <LogOut size={12} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={onSignIn}
            >
              <LogIn size={13} aria-hidden="true" />
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
