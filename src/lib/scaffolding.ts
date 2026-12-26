import type { PlayerState } from '../types/rounds';
import type { UiStageTier } from '../components/TopLedgerStrip';

export interface ScaffoldingProfile {
  /** Max number of suggested question chips to display (0 = training wheels off) */
  maxSuggestedQuestions: number;
  /** Whether to show explicit "-- (Check needed)" skeleton vital rows in Living Case Notes */
  vitalPromptMode: 'full' | 'minimal' | 'none';
  /** Human-readable badge for subtle transparency */
  tierLabel: string;
}

/**
 * Computes how much "training-wheel" scaffolding to show based on both
 * clinic stage and Marina's earned mastery in player_state.
 * - Stage 1 + novice: full suggested questions & full "Check needed" prompts
 * - Stage 2 or intermediate mastery: faded (1–2 questions, minimal vital reminders)
 * - Stage 3–4 or mastered skills: zero training wheels (pure clinical autonomy)
 */
export function computeScaffoldingProfile(
  uiStage: UiStageTier,
  playerState: PlayerState,
): ScaffoldingProfile {
  const interviewLevel = playerState.skills.interview_timeline?.effective_level ?? 1;
  const tempLevel = playerState.skills.vitals_temp?.effective_level ?? 1;
  const bpLevel = playerState.skills.vitals_bp?.effective_level ?? 1;
  const masteredVitalsCount =
    (tempLevel >= 3 ? 1 : 0) + (bpLevel >= 3 ? 1 : 0);

  // Suggested questions training-wheels fade
  let maxSuggestedQuestions = 4;
  if (uiStage === 3 || interviewLevel >= 3) {
    maxSuggestedQuestions = 0;
  } else if (uiStage === 2 || interviewLevel === 2) {
    maxSuggestedQuestions = 2;
  }

  // Living Case Notes "Check needed" training-wheels fade
  let vitalPromptMode: 'full' | 'minimal' | 'none' = 'full';
  if (uiStage === 3 || masteredVitalsCount >= 2) {
    vitalPromptMode = 'none';
  } else if (uiStage === 2 || masteredVitalsCount === 1) {
    vitalPromptMode = 'minimal';
  }

  const tierLabel =
    maxSuggestedQuestions === 0 && vitalPromptMode === 'none'
      ? 'Autonomous (No Training Wheels)'
      : uiStage === 1 && vitalPromptMode === 'full'
        ? 'Guided Scaffolding'
        : 'Fading Scaffolding';

  return {
    maxSuggestedQuestions,
    vitalPromptMode,
    tierLabel,
  };
}
