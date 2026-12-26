import type {
  ConceptDomain,
  PlayerState,
} from '../types/rounds';
import type { UiStageTier } from '../components/TopLedgerStrip';
import { CONCEPT_CATALOG, CONCEPT_DEPTH_RANK, SKILL_TREE_CATALOG } from './playerState';

export interface RotationBlueprint {
  id: string;
  caseNumber: number;
  title: string;
  stage: 1 | 2 | 3 | 4;
  uiStagePreview: UiStageTier;
  specialtyLabel: string;
  entryModeLabel: string;
  newDimension: string;
  summary: string;
  scienceRoots: string[];
  playable: boolean;
}

export const ROTATION_SPIRAL_BLUEPRINTS: RotationBlueprint[] = [
  {
    id: 'pcp_001_otitis',
    caseNumber: 1,
    title: 'The Restless Morning in Room 2',
    stage: 1,
    uiStagePreview: 1,
    specialtyLabel: 'Primary Care · Solo',
    entryModeLabel: 'Fresh Intake',
    newDimension: 'Blank chart, bilateral comparison & multi-contact history',
    summary:
      'Build bedside craft: spot subtle ear guarding, measure baseline vitals, compare both eardrums, and catch a home medication omission.',
    scienceRoots: [
      'eustachian_drainage',
      'hydrostatic_ear_pressure',
      'bacterial_vs_viral_cell',
      'beta_lactam_pharmacology',
    ],
    playable: true,
  },
  {
    id: 'uc_002_handoff_audit',
    caseNumber: 2,
    title: 'The Rushed Triage Note',
    stage: 2,
    uiStagePreview: 2,
    specialtyLabel: 'Urgent Care · With MA',
    entryModeLabel: 'Fresh Intake + Delegation',
    newDimension: 'Auditing an incomplete MA handoff + full test catalog',
    summary:
      'Practice trusting-but-verifying a rushed intake note while choosing from the unfiltered All Tests & Labs catalog.',
    scienceRoots: ['antipyretic_masking', 'immune_pyrexia'],
    playable: false,
  },
  {
    id: 'uc_003_breath_sounds',
    caseNumber: 3,
    title: 'The Quiet Wheeze After Recess',
    stage: 2,
    uiStagePreview: 2,
    specialtyLabel: 'Urgent Care · Order Sets',
    entryModeLabel: 'Fresh Intake',
    newDimension: 'Auscultation contrast + custom Routine Test Bundles',
    summary:
      'Use baseline-vs-patient lung sounds and airway physics to separate reactive bronchospasm from infection.',
    scienceRoots: ['acoustic_impedance', 'immune_pyrexia'],
    playable: false,
  },
  {
    id: 'er_004_unknown_arrival',
    caseNumber: 4,
    title: 'Bay 4: Unresponsive Arrival',
    stage: 3,
    uiStagePreview: 3,
    specialtyLabel: 'Emergency Room · Parallel RN',
    entryModeLabel: 'Unknown Identity Intake',
    newDimension: 'Unidentified patient, parallel RN delegation & active clock',
    summary:
      'Stabilize first when name, age, and story start completely blank—relying on bedside observation and parallel nursing checks.',
    scienceRoots: ['hydrostatic_ear_pressure', 'antipyretic_masking'],
    playable: false,
  },
  {
    id: 'icu_005_decompensation',
    caseNumber: 5,
    title: 'Hospital Day 4: Quiet Drift',
    stage: 4,
    uiStagePreview: 3,
    specialtyLabel: 'ICU · Chief Diagnostician',
    entryModeLabel: 'Prior Workup / Handoff',
    newDimension: 'Longitudinal vital trends & avoiding repeated failed plans',
    summary:
      'Spot subtle multi-day trajectory shifts in prior vitals and labs, question anchoring traps, and synthesize first-principles physiology.',
    scienceRoots: [
      'bacterial_vs_viral_cell',
      'beta_lactam_pharmacology',
      'immune_pyrexia',
    ],
    playable: false,
  },
];

export interface DepthLayerStatus {
  layerNumber: 1 | 2 | 3 | 4;
  name: string;
  tagline: string;
  progressPct: number;
}

export interface CaseDirectorRecommendation {
  priority: 'refresher' | 'consolidate' | 'deepen_science' | 'advance_spiral';
  headline: string;
  rationale: string;
  oneNewDimension: string;
  suggestedActionLabel: string;
  suggestedActionType: 'resume_refresher' | 'replay_consolidate' | 'open_science_lab' | 'preview_stage_2' | 'preview_stage_3';
  currentLayer: DepthLayerStatus;
  flowChannelLabel: string;
  domainCounts: Record<ConceptDomain, { explored: number; total: number }>;
  unexploredDeepDiveCount: number;
}

/**
 * Lightweight client-side Case Director implementing the Depth-Peeling Spiral
 * and "One New Dimension Per Case" Flow rule:
 *   1. Refresher due (decay or missed check) -> calm single-question callback
 *   2. Recent struggle (missed check / wrong diagnosis) -> consolidate with gentle support
 *   3. Curiosity invitation -> optional physics/bio/chem deep dive after a clean case
 *   4. Spiral advance -> introduce exactly one new clinical/cognitive dimension
 */
export function evaluateCaseDirector(
  playerState: PlayerState,
): CaseDirectorRecommendation {
  const skills = Object.values(playerState.skills);
  const activeRefreshers = Object.entries(playerState.skills).filter(([, s]) =>
    Boolean(s.refresher_reason),
  );
  const masteredCount = skills.filter((s) => s.delegation_unlocked).length;
  const practicedCount = skills.filter((s) => s.level >= 2).length;

  const domainCounts: Record<ConceptDomain, { explored: number; total: number }> = {
    anatomy: { explored: 0, total: 0 },
    biology: { explored: 0, total: 0 },
    chemistry: { explored: 0, total: 0 },
    physics: { explored: 0, total: 0 },
  };

  let intuitionOrHigher = 0;
  let deepDiveOrHigher = 0;
  let appliedCount = 0;

  for (const meta of CONCEPT_CATALOG) {
    domainCounts[meta.domain].total += 1;
    const node = playerState.concepts[meta.id];
    const rank = node ? CONCEPT_DEPTH_RANK[node.depth] : 0;
    if (rank >= 1) {
      intuitionOrHigher += 1;
      domainCounts[meta.domain].explored += 1;
    }
    if (rank >= 2) deepDiveOrHigher += 1;
    if (rank >= 3) appliedCount += 1;
  }

  const totalConcepts = CONCEPT_CATALOG.length || 1;
  const unexploredDeepDiveCount = Math.max(0, 4 - deepDiveOrHigher);

  // Determine current Depth-Peeling Spiral layer
  let currentLayer: DepthLayerStatus;
  if (appliedCount >= 3 || (masteredCount >= 4 && deepDiveOrHigher >= 4)) {
    currentLayer = {
      layerNumber: 4,
      name: 'Layer 4 · First-Principles Science',
      tagline: 'Linking bedside judgment directly to physics, biology, and chemistry mechanisms.',
      progressPct: Math.min(100, Math.round((deepDiveOrHigher / totalConcepts) * 100)),
    };
  } else if (deepDiveOrHigher >= 2 || masteredCount >= 2) {
    currentLayer = {
      layerNumber: 3,
      name: 'Layer 3 · Mechanism & Pharmacology',
      tagline: 'Explaining why treatments reach their target—and delegating routine checks.',
      progressPct: Math.min(100, Math.round(((masteredCount + deepDiveOrHigher) / 8) * 100)),
    };
  } else if (practicedCount >= 3 || intuitionOrHigher >= 2) {
    currentLayer = {
      layerNumber: 2,
      name: 'Layer 2 · Anatomy & Clinical Patterns',
      tagline: 'Comparing healthy baselines to abnormal clues and ranking competing possibilities.',
      progressPct: Math.min(100, Math.round(((practicedCount + intuitionOrHigher) / 10) * 100)),
    };
  } else {
    currentLayer = {
      layerNumber: 1,
      name: 'Layer 1 · Bedside Craft & Play',
      tagline: 'Hands-on observation, listening, and building comfort with core clinic tools.',
      progressPct: Math.min(100, Math.max(12, Math.round((practicedCount / 5) * 100))),
    };
  }

  const latestCase = playerState.completed_cases[0];
  const hasCleanWin = playerState.completed_cases.some(
    (c) => c.diagnosis_matched && c.missed_checks.length === 0,
  );

  // Priority 1: Gentle Refresher Due
  if (activeRefreshers.length > 0) {
    const [skillId] = activeRefreshers[0];
    const meta = SKILL_TREE_CATALOG.find((s) => s.id === skillId);
    return {
      priority: 'refresher',
      headline: `Quick Callback Refresher: ${meta?.label ?? skillId}`,
      rationale:
        'One skill has an amber refresher dot. Re-running it once with a plain-English rationale immediately restores delegation without losing your progress.',
      oneNewDimension: 'Zero new complexity — calm single-skill retrieval check',
      suggestedActionLabel: 'Return to Room & Clear Refresher',
      suggestedActionType: 'resume_refresher',
      currentLayer,
      flowChannelLabel: 'Gentle Callback · Protecting Retention',
      domainCounts,
      unexploredDeepDiveCount,
    };
  }

  // Priority 2: Consolidation after a bumpy round
  if (latestCase && (!latestCase.diagnosis_matched || latestCase.missed_checks.length > 0)) {
    return {
      priority: 'consolidate',
      headline: 'Consolidate Room 2 Before Adding Complexity',
      rationale:
        'Your last sign-off missed a key check or target call. Adaptive guidance is keeping attending prompts supportive so you can lock in a clean bedside sequence first.',
      oneNewDimension: 'Same familiar room — focus on complete baseline-vs-abnormal comparison',
      suggestedActionLabel: 'Replay Case #1 Cleanly',
      suggestedActionType: 'replay_consolidate',
      currentLayer,
      flowChannelLabel: 'Consolidation · Keeping Flow Calm',
      domainCounts,
      unexploredDeepDiveCount,
    };
  }

  // Priority 3: Clean win on Case #1 -> Invite Optional Science Deep Dive if unexplored
  if (hasCleanWin && deepDiveOrHigher < 2) {
    return {
      priority: 'deepen_science',
      headline: 'Optional Zoom Deeper: Why Did Leo’s Ear Thump at 2 a.m.?',
      rationale:
        'You solved Room 2 cleanly! Before stepping up to Urgent Care, you can peek under the hood with two 60-second interactive models (fluid pressure physics + antibiotic biology).',
      oneNewDimension: 'Adds mechanism intuition (Physics + Bio/Chem) with zero extra time pressure',
      suggestedActionLabel: 'Open Case #1 Science Lab',
      suggestedActionType: 'open_science_lab',
      currentLayer,
      flowChannelLabel: 'In the Flow Channel · Ready to Peel a Layer',
      domainCounts,
      unexploredDeepDiveCount,
    };
  }

  // Priority 4: Spiral Advance (One New Dimension)
  if (hasCleanWin && masteredCount >= 2) {
    return {
      priority: 'advance_spiral',
      headline: 'Ready for Stage 3–4 Preview: Unknown Intake & Independent Mode',
      rationale:
        'Your core skills and science intuition are steady. Try stepping into Stage 3–4 preview where patient identity starts blank and you work fully independently.',
      oneNewDimension: 'One new dimension: unidentified intake + pure free-form differentials',
      suggestedActionLabel: 'Try Stage 3–4 Unknown Intake',
      suggestedActionType: 'preview_stage_3',
      currentLayer,
      flowChannelLabel: 'In the Flow Channel · Expanding Autonomy',
      domainCounts,
      unexploredDeepDiveCount,
    };
  }

  if (hasCleanWin || practicedCount >= 3) {
    return {
      priority: 'advance_spiral',
      headline: 'Next Spiral Step: Stage 2 Urgent Care (Light Guidance + Delegation)',
      rationale:
        'You have the hang of solo bedside checks. Step into Stage 2 preview to unlock the unfiltered All Tests & Labs catalog, custom hotbar, and parallel MA delegation.',
      oneNewDimension: 'One new dimension: choosing from the full catalog + delegating mastered checks',
      suggestedActionLabel: 'Switch to Stage 2 Urgent Care',
      suggestedActionType: 'preview_stage_2',
      currentLayer,
      flowChannelLabel: 'In the Flow Channel · Smooth Step Up',
      domainCounts,
      unexploredDeepDiveCount,
    };
  }

  return {
    priority: 'advance_spiral',
    headline: 'Start in Room 2: Observe, Listen & Compare Both Ears',
    rationale:
      'Begin at Stage 1 with full attending guidance. Gather Leo’s story from Mom and Leo, measure blank vitals, and contrast his healthy left eardrum with his sore right eardrum.',
    oneNewDimension: 'Baseline craft: hands-on tools & Living Case Notes',
    suggestedActionLabel: 'Continue Room 2',
    suggestedActionType: 'resume_refresher',
    currentLayer,
    flowChannelLabel: 'Warm-Up · Play-First Onboarding',
    domainCounts,
    unexploredDeepDiveCount,
  };
}
