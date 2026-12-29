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
    specialtyLabel: 'Primary Care · Room 2',
    entryModeLabel: 'Fresh Intake',
    newDimension: 'Core bedside tools, bilateral comparison & Living Case Notes',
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
    id: 'pcp_002_strep',
    caseNumber: 2,
    title: 'The Sore Throat in Room 3',
    stage: 1,
    uiStagePreview: 1,
    specialtyLabel: 'Primary Care · Room 3',
    entryModeLabel: 'Fresh Intake + 1 New Test',
    newDimension: 'Rapid Strep Swab & viral vs. bacterial throat exam',
    summary:
      'Same familiar Primary Care setting—one new challenge: weigh Centor clues (fever, exudates, no cough, tender nodes) and confirm with a Rapid Strep Swab.',
    scienceRoots: [
      'bacterial_vs_viral_cell',
      'beta_lactam_pharmacology',
      'immune_pyrexia',
    ],
    playable: true,
  },
  {
    id: 'pcp_003_wheeze',
    caseNumber: 3,
    title: 'The Quiet Wheeze in Room 4',
    stage: 1,
    uiStagePreview: 1,
    specialtyLabel: 'Primary Care · Room 4',
    entryModeLabel: 'Fresh Intake + 1 New Contrast',
    newDimension: 'Lung auscultation contrast & bronchodilator trial',
    summary:
      'Stay in Primary Care and focus on one new exam skill: distinguishing expiratory wheezes from normal vesicular breath sounds.',
    scienceRoots: ['acoustic_impedance', 'immune_pyrexia'],
    playable: false,
  },
  {
    id: 'uc_004_ankle',
    caseNumber: 4,
    title: 'Sprain or Fracture?',
    stage: 2,
    uiStagePreview: 2,
    specialtyLabel: 'Urgent Care · With MA',
    entryModeLabel: 'New Setting + Imaging',
    newDimension: 'First step into Urgent Care: Ottawa rules & ordering an X-ray',
    summary:
      'Graduate to Urgent Care with a medical assistant, practice targeted bone palpation, and order imaging only when indicated.',
    scienceRoots: ['antipyretic_masking'],
    playable: false,
  },
  {
    id: 'er_005_unknown_arrival',
    caseNumber: 5,
    title: 'Bay 4: Unresponsive Arrival',
    stage: 3,
    uiStagePreview: 3,
    specialtyLabel: 'Emergency Room · Parallel RN',
    entryModeLabel: 'Unknown Identity Intake',
    newDimension: 'Unidentified patient, parallel RN delegation & active clock',
    summary:
      'Stabilize first when name, age, and story start blank—relying on bedside observation and parallel nursing checks.',
    scienceRoots: ['hydrostatic_ear_pressure', 'antipyretic_masking'],
    playable: false,
  },
  {
    id: 'icu_006_decompensation',
    caseNumber: 6,
    title: 'Hospital Day 4: Quiet Drift',
    stage: 4,
    uiStagePreview: 3,
    specialtyLabel: 'ICU · Deep-End Challenge',
    entryModeLabel: 'Prior Workup / Handoff',
    newDimension: 'Longitudinal vital trends & avoiding anchoring traps',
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
  suggestedActionType: 'resume_refresher' | 'replay_consolidate' | 'open_science_lab';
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
      flowChannelLabel: 'Refresher Recommended',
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
      oneNewDimension: 'Complete baseline-vs-abnormal comparison in Room 2',
      suggestedActionLabel: 'Replay Case #1 Cleanly',
      suggestedActionType: 'replay_consolidate',
      currentLayer,
      flowChannelLabel: 'Consolidation Round',
      domainCounts,
      unexploredDeepDiveCount,
    };
  }

  // Priority 3: Clean win on Case #1 -> Invite Optional Science Deep Dive if unexplored
  if (hasCleanWin && deepDiveOrHigher < 2) {
    return {
      priority: 'deepen_science',
      headline: 'Optional Zoom Deeper: Why Did Leah’s Ear Thump at 2 a.m.?',
      rationale:
        'You solved Room 2 cleanly! Before stepping up to Urgent Care, you can peek under the hood with two 60-second interactive models (fluid pressure physics + antibiotic biology).',
      oneNewDimension: 'Fluid pressure physics + antibiotic biology (no time pressure)',
      suggestedActionLabel: 'Open Case #1 Science Lab',
      suggestedActionType: 'open_science_lab',
      currentLayer,
      flowChannelLabel: 'Ready to Explore Deeper',
      domainCounts,
      unexploredDeepDiveCount,
    };
  }

  // Priority 4: Spiral Advance (One New Dimension)
  if (hasCleanWin && masteredCount >= 2) {
    return {
      priority: 'advance_spiral',
      headline: 'Ready for Upcoming Higher-Acuity Cases (ER / ICU)',
      rationale:
        'Your core skills and science intuition are steady. Upcoming cases will place new patients in Urgent Care, ER, and ICU settings with fewer hints, unidentified intake, and broader tools (labs, imaging, and team delegation).',
      oneNewDimension: 'Unidentified intake + pure free-form differentials',
      suggestedActionLabel: 'Replay Case #1 Fresh',
      suggestedActionType: 'replay_consolidate',
      currentLayer,
      flowChannelLabel: 'Ready for Higher Complexity',
      domainCounts,
      unexploredDeepDiveCount,
    };
  }

  if (hasCleanWin || practicedCount >= 3) {
    return {
      priority: 'advance_spiral',
      headline: 'Building Toward Urgent Care & Expanded Tools',
      rationale:
        'You have the hang of solo bedside checks. In upcoming cases, you will graduate to Urgent Care patients with expanded labs, imaging, and team delegation as your skills solidify.',
      oneNewDimension: 'Choosing from the full catalog + delegating mastered checks',
      suggestedActionLabel: 'Explore Science Deep-Dive',
      suggestedActionType: 'open_science_lab',
      currentLayer,
      flowChannelLabel: 'Next Rotation Ready',
      domainCounts,
      unexploredDeepDiveCount,
    };
  }

  return {
    priority: 'advance_spiral',
    headline: 'Start in Room 2: Observe, Listen & Compare Both Ears',
    rationale:
      'Begin in the Primary Care Clinic with full attending support. Gather Leah’s story from Mom and Leah, measure blank vitals, and contrast her healthy left eardrum with her sore right eardrum.',
    oneNewDimension: 'Hands-on bedside tools & Living Case Notes',
    suggestedActionLabel: 'Continue Room 2',
    suggestedActionType: 'resume_refresher',
    currentLayer,
    flowChannelLabel: 'Getting Started',
    domainCounts,
    unexploredDeepDiveCount,
  };
}
