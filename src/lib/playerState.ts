import type {
  CompletedCaseSummary,
  GlossaryTerm,
  PlayerState,
  SkillNodeState,
} from '../types/rounds';

export const PLAYER_STATE_STORAGE_KEY = 'the_rounds_player_state_v1';

export interface SkillTreeMetadata {
  id: string;
  label: string;
  layer: 'foundations' | 'integration';
  description: string;
}

export const SKILL_TREE_CATALOG: SkillTreeMetadata[] = [
  {
    id: 'inspection_general',
    label: 'Bedside & Head/Neck Inspection',
    layer: 'foundations',
    description: 'Spot posture cues, tragal tenderness, and mastoid red flags before instruments.',
  },
  {
    id: 'vitals_temp',
    label: 'Temperature & Fever Context',
    layer: 'foundations',
    description: 'Measure core temperature and interpret it alongside home antipyretics.',
  },
  {
    id: 'vitals_bp',
    label: 'BP, Pulse & Pediatric Weight',
    layer: 'foundations',
    description: 'Assess perfusion stability and verify weight in kg prior to dosing.',
  },
  {
    id: 'otoscope',
    label: 'Bilateral Otoscopy',
    layer: 'foundations',
    description: 'Compare healthy baseline drum against bulging, erythema, and effusion.',
  },
  {
    id: 'stethoscope',
    label: 'Cardiopulmonary Auscultation',
    layer: 'foundations',
    description: 'Distinguish clear vesicular breath sounds and febrile heart rate from mimics.',
  },
  {
    id: 'interview_timeline',
    label: 'Multi-Contact History & Handoffs',
    layer: 'foundations',
    description: 'Reconcile patient, caregiver, pharmacy pages, and incomplete off-shift notes.',
  },
  {
    id: 'differential_ranking',
    label: 'Differential Ranking & Tombstones',
    layer: 'integration',
    description: 'Rank likely causes and explicitly rule out mimics with chart-anchored reasons.',
  },
  {
    id: 'soap_plan_safety',
    label: 'Safe Plan & Allergy/Weight Check',
    layer: 'integration',
    description: 'Pair targeted treatment or watchful waiting with analgesia and return precautions.',
  },
];

function createDefaultSkill(overrides?: Partial<SkillNodeState>): SkillNodeState {
  return {
    level: 1,
    effective_level: 1,
    rationale_passes: 0,
    terms_used: [],
    last_practiced_at: null,
    stability_days: 5,
    delegation_unlocked: false,
    refresher_reason: null,
    ...overrides,
  };
}

export function createDefaultPlayerState(): PlayerState {
  const skills: Record<string, SkillNodeState> = {};
  for (const meta of SKILL_TREE_CATALOG) {
    skills[meta.id] = createDefaultSkill();
  }
  return {
    skills,
    pinned_quick_tools: ['vitals_bp', 'vitals_temp', 'otoscope'],
    custom_order_sets: [],
    pocket_glossary: [],
    completed_cases: [],
  };
}

/**
 * Computes retrievability-aware effective mastery using a gentle spaced-review
 * half-life model. Time decay never strips clinic rank; it only schedules a
 * quiet refresher on a mastered skill whose stability window has elapsed.
 */
export function evaluateSkillDecay(
  skill: SkillNodeState,
  nowMs: number = Date.now(),
): SkillNodeState {
  if (!skill.last_practiced_at || skill.level < 3) {
    return {
      ...skill,
      delegation_unlocked: skill.level === 3 && skill.effective_level === 3 && !skill.refresher_reason,
    };
  }

  const lastMs = Date.parse(skill.last_practiced_at);
  if (Number.isNaN(lastMs)) {
    return skill;
  }

  const elapsedDays = Math.max(0, (nowMs - lastMs) / (1000 * 60 * 60 * 24));
  const stability = Math.max(1, skill.stability_days || 5);
  // Retrievability R = exp(-ln(2) * elapsed / stability)
  const retrievability = Math.exp((-Math.LN2 * elapsedDays) / stability);

  if (retrievability < 0.5 && skill.effective_level === 3) {
    return {
      ...skill,
      effective_level: 2,
      delegation_unlocked: false,
      refresher_reason:
        skill.refresher_reason ??
        `Unpracticed for ${Math.round(elapsedDays)}d (stability ${stability}d); one quick rationale restores delegation.`,
    };
  }

  return {
    ...skill,
    delegation_unlocked: skill.level === 3 && skill.effective_level === 3 && !skill.refresher_reason,
  };
}

export function loadPlayerState(): PlayerState {
  const fallback = createDefaultPlayerState();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(PLAYER_STATE_STORAGE_KEY);
    if (!raw) {
      savePlayerState(fallback);
      return fallback;
    }

    const parsed = JSON.parse(raw) as Partial<PlayerState>;
    const mergedSkills: Record<string, SkillNodeState> = { ...fallback.skills };
    if (parsed.skills && typeof parsed.skills === 'object') {
      for (const [id, value] of Object.entries(parsed.skills)) {
        if (value && typeof value === 'object') {
          mergedSkills[id] = evaluateSkillDecay({
            ...createDefaultSkill(),
            ...value,
          });
        }
      }
    }

    const hydrated: PlayerState = {
      skills: mergedSkills,
      pinned_quick_tools: Array.isArray(parsed.pinned_quick_tools)
        ? parsed.pinned_quick_tools
        : fallback.pinned_quick_tools,
      custom_order_sets: Array.isArray(parsed.custom_order_sets)
        ? parsed.custom_order_sets
        : [],
      pocket_glossary: Array.isArray(parsed.pocket_glossary)
        ? parsed.pocket_glossary
        : [],
      completed_cases: Array.isArray(parsed.completed_cases)
        ? parsed.completed_cases
        : [],
    };
    return hydrated;
  } catch {
    return fallback;
  }
}

export function savePlayerState(state: PlayerState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PLAYER_STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy mode failures gracefully
  }
}

export function recordSkillPractice(
  state: PlayerState,
  skillId: string,
  options: {
    passedRationale: boolean;
    matchedTerms?: string[];
    thresholdCases?: number;
  },
): PlayerState {
  const nowIso = new Date().toISOString();
  const current = state.skills[skillId] ?? createDefaultSkill();
  const threshold = options.thresholdCases ?? 2;
  const mergedTerms = Array.from(
    new Set([...current.terms_used, ...(options.matchedTerms ?? [])]),
  );

  let nextLevel = current.level;
  let nextEffective = current.effective_level;
  let nextPasses = current.rationale_passes;
  let nextStability = current.stability_days || 5;
  let nextRefresher = current.refresher_reason;

  // Clearing a refresher immediately restores delegation without re-grinding Level 1
  if (current.refresher_reason && options.passedRationale) {
    nextEffective = current.level;
    nextRefresher = null;
    nextStability = Math.min(30, Math.round(nextStability * 1.6));
    nextPasses += 1;
  } else if (current.level === 1) {
    // Level 1 guided execution completed -> advance to Level 2 (Justify the Check)
    nextLevel = 2;
    nextEffective = 2;
  } else if (current.level === 2 && options.passedRationale) {
    nextPasses += 1;
    if (nextPasses >= threshold) {
      nextLevel = 3;
      nextEffective = 3;
      nextStability = 7;
    } else {
      nextEffective = 2;
    }
  } else if (current.level === 3 && options.passedRationale) {
    nextEffective = 3;
    nextRefresher = null;
    nextStability = Math.min(45, Math.round(nextStability * 1.5));
  }

  const updatedSkill: SkillNodeState = {
    level: nextLevel,
    effective_level: nextEffective,
    rationale_passes: nextPasses,
    terms_used: mergedTerms,
    last_practiced_at: nowIso,
    stability_days: nextStability,
    delegation_unlocked: nextLevel === 3 && nextEffective === 3 && !nextRefresher,
    refresher_reason: nextRefresher,
  };

  const nextState: PlayerState = {
    ...state,
    skills: {
      ...state.skills,
      [skillId]: updatedSkill,
    },
  };
  savePlayerState(nextState);
  return nextState;
}

export function flagSkillForRefresher(
  state: PlayerState,
  skillId: string,
  reason: string,
): PlayerState {
  const current = state.skills[skillId] ?? createDefaultSkill();
  const nextEffective: 1 | 2 | 3 = current.level === 1 ? 1 : 2;
  const updatedSkill: SkillNodeState = {
    ...current,
    effective_level: nextEffective,
    delegation_unlocked: false,
    refresher_reason: reason,
  };
  const nextState: PlayerState = {
    ...state,
    skills: {
      ...state.skills,
      [skillId]: updatedSkill,
    },
  };
  savePlayerState(nextState);
  return nextState;
}

export function logGlossaryTerm(
  state: PlayerState,
  termEntry: GlossaryTerm,
): PlayerState {
  const alreadyLogged = state.pocket_glossary.some(
    (item) => item.term.toLowerCase() === termEntry.term.toLowerCase(),
  );
  if (alreadyLogged) return state;

  const nextState: PlayerState = {
    ...state,
    pocket_glossary: [
      {
        ...termEntry,
        collected_at: new Date().toISOString(),
      },
      ...state.pocket_glossary,
    ],
  };
  savePlayerState(nextState);
  return nextState;
}

export function togglePinnedQuickTool(
  state: PlayerState,
  toolId: string,
): PlayerState {
  const exists = state.pinned_quick_tools.includes(toolId);
  if (!exists && state.pinned_quick_tools.length >= 6) {
    return state;
  }
  const nextPinned = exists
    ? state.pinned_quick_tools.filter((id) => id !== toolId)
    : [...state.pinned_quick_tools, toolId];
  const nextState: PlayerState = {
    ...state,
    pinned_quick_tools: nextPinned,
  };
  savePlayerState(nextState);
  return nextState;
}

export function addCustomOrderSet(
  state: PlayerState,
  orderSet: PlayerState['custom_order_sets'][number],
): PlayerState {
  const nextState: PlayerState = {
    ...state,
    custom_order_sets: [orderSet, ...state.custom_order_sets.slice(0, 9)],
  };
  savePlayerState(nextState);
  return nextState;
}

export function recordCompletedCase(
  state: PlayerState,
  summary: CompletedCaseSummary,
): PlayerState {
  const nextState: PlayerState = {
    ...state,
    completed_cases: [summary, ...state.completed_cases.slice(0, 19)],
  };
  savePlayerState(nextState);
  return nextState;
}

export function resetPlayerState(): PlayerState {
  const fresh = createDefaultPlayerState();
  savePlayerState(fresh);
  return fresh;
}
