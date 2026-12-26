import type { PlayerState } from '../types/rounds';
import type { UiStageTier } from '../components/TopLedgerStrip';

export type TrainingWheelMode = 'guided' | 'fading' | 'freeform';

export interface ScaffoldingProfile {
  /** Max number of suggested question chips to display (0 = training wheels off) */
  maxSuggestedQuestions: number;
  /** Whether to show explicit "-- (Check needed)" skeleton vital rows in Living Case Notes */
  vitalPromptMode: 'full' | 'minimal' | 'none';
  /**
   * How conversation -> Living Case Notes capture behaves:
   * - 'guided': softly highlights key passages in chat + auto-suggests editable note text on click/select
   * - 'fading': no inline passage highlights; clicking/highlighting captures raw text for player to edit
   * - 'freeform': no highlights and no auto-suggestions; player formulates notes in their own words
   */
  noteTakingMode: TrainingWheelMode;
  /**
   * How Competing Possibilities entry behaves:
   * - 'guided': free-form input + optional starter ideas list
   * - 'fading': free-form input only (with optional single-hint button)
   * - 'freeform': pure medical mystery — free-form hypothesis + test/rule-out strategy only
   */
  possibilitiesMode: TrainingWheelMode;
  tierLabel: string;
}

/**
 * Unified training-wheels fade across all four learning scaffolds:
 * 1. Suggested chat questions
 * 2. Vital-sign "Check needed" prompts
 * 3. Conversation passage highlights & auto-suggested case notes
 * 4. Competing Possibilities starter ideas vs. pure free-form reasoning
 */
export function computeScaffoldingProfile(
  uiStage: UiStageTier,
  playerState: PlayerState,
): ScaffoldingProfile {
  const override = playerState.scaffolding_override ?? 'auto';

  if (override === 'guided') {
    return {
      maxSuggestedQuestions: 4,
      vitalPromptMode: 'full',
      noteTakingMode: 'guided',
      possibilitiesMode: 'guided',
      tierLabel: 'Guided Scaffolding (Pinned)',
    };
  }

  if (override === 'freeform') {
    return {
      maxSuggestedQuestions: 0,
      vitalPromptMode: 'none',
      noteTakingMode: 'freeform',
      possibilitiesMode: 'freeform',
      tierLabel: 'No Training Wheels (Mystery)',
    };
  }

  const interviewLevel = playerState.skills.interview_timeline?.effective_level ?? 1;
  const diffLevel = playerState.skills.differential_ranking?.effective_level ?? 1;
  const tempLevel = playerState.skills.vitals_temp?.effective_level ?? 1;
  const bpLevel = playerState.skills.vitals_bp?.effective_level ?? 1;
  const masteredVitalsCount =
    (tempLevel >= 3 ? 1 : 0) + (bpLevel >= 3 ? 1 : 0);

  // Flow protection: if the most recent completed case had missed checks or an off-target call,
  // avoid aggressively ripping away scaffolding on Stage 1-2.
  const latestCase = playerState.completed_cases[0];
  const needsGentleConsolidation =
    Boolean(latestCase) &&
    (!latestCase.diagnosis_matched || latestCase.missed_checks.length > 0) &&
    uiStage < 3;

  // 1. Suggested questions fade (4 -> 2 -> 0)
  let maxSuggestedQuestions = 4;
  if (uiStage === 3 || interviewLevel >= 3) {
    maxSuggestedQuestions = 0;
  } else if (uiStage === 2 || interviewLevel === 2) {
    maxSuggestedQuestions = needsGentleConsolidation ? 3 : 2;
  }

  // 2. "Check needed" vital prompts fade (full -> minimal -> none)
  let vitalPromptMode: 'full' | 'minimal' | 'none' = 'full';
  if (uiStage === 3 || masteredVitalsCount >= 2) {
    vitalPromptMode = 'none';
  } else if (uiStage === 2 || masteredVitalsCount === 1) {
    vitalPromptMode = needsGentleConsolidation ? 'full' : 'minimal';
  }

  // 3. Conversation note-taking training wheels fade (guided -> fading -> freeform)
  let noteTakingMode: TrainingWheelMode = 'guided';
  if (uiStage === 3 || interviewLevel >= 3) {
    noteTakingMode = 'freeform';
  } else if (uiStage === 2 || interviewLevel === 2) {
    noteTakingMode = needsGentleConsolidation ? 'guided' : 'fading';
  }

  // 4. Competing Possibilities training wheels fade (guided -> fading -> freeform)
  let possibilitiesMode: TrainingWheelMode = 'guided';
  if (uiStage === 3 || diffLevel >= 3) {
    possibilitiesMode = 'freeform';
  } else if (uiStage === 2 || diffLevel === 2) {
    possibilitiesMode = needsGentleConsolidation ? 'guided' : 'fading';
  }

  const tierLabel =
    noteTakingMode === 'freeform' && possibilitiesMode === 'freeform'
      ? 'Autonomous (Auto-Faded)'
      : uiStage === 1 && noteTakingMode === 'guided'
        ? 'Guided Scaffolding (Auto)'
        : 'Fading Scaffolding (Auto)';

  return {
    maxSuggestedQuestions,
    vitalPromptMode,
    noteTakingMode,
    possibilitiesMode,
    tierLabel,
  };
}
