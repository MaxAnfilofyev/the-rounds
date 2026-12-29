import type {
  CompletedCaseSummary,
  ConceptDepth,
  ConceptDomain,
  ConceptNodeState,
  GlossaryTerm,
  PlayerState,
  ScaffoldingOverride,
  SkillNodeState,
  TermMasteryEntry,
} from '../types/rounds';

export const PLAYER_STATE_STORAGE_KEY = 'the_rounds_player_state_v1';

export interface SkillTreeMetadata {
  id: string;
  label: string;
  layer: 'foundations' | 'integration';
  description: string;
}

export interface ConceptMetadata {
  id: string;
  label: string;
  domain: ConceptDomain;
  plainHook: string;
  deepQuestion: string;
  linkedCaseId?: string;
}

export const CONCEPT_DEPTH_RANK: Record<ConceptDepth, number> = {
  unseen: 0,
  intuition: 1,
  deep_dive: 2,
  applied: 3,
};

export const CONCEPT_CATALOG: ConceptMetadata[] = [
  {
    id: 'eustachian_drainage',
    label: 'Eustachian Tube & Middle-Ear Chamber',
    domain: 'anatomy',
    plainHook: 'How a narrow tube behind the nose equalizes ear pressure—and clogs after a cold.',
    deepQuestion: 'Why are young children more prone to middle-ear fluid buildup than adults?',
    linkedCaseId: 'pcp_001_otitis',
  },
  {
    id: 'tympanic_landmarks',
    label: 'Tympanic Membrane & Cone of Light',
    domain: 'anatomy',
    plainHook: 'Reading translucency, landmarks, and bulging curves across the eardrum.',
    deepQuestion: 'Why does trapped effusion erase the crisp triangle of reflected light?',
    linkedCaseId: 'pcp_001_otitis',
  },
  {
    id: 'hydrostatic_ear_pressure',
    label: 'Hydrostatic Fluid Pressure & Supine Pain',
    domain: 'physics',
    plainHook: 'Why lying flat on a pillow makes a fluid-filled middle ear thump louder at 2 a.m.',
    deepQuestion: 'How do head-tilt gravity vectors and capillary engorgement elevate pressure behind the drum?',
    linkedCaseId: 'pcp_001_otitis',
  },
  {
    id: 'acoustic_impedance',
    label: 'Acoustic Impedance & Muffled Sound',
    domain: 'physics',
    plainHook: 'Why fluid behind the eardrum makes voices sound "under a blanket."',
    deepQuestion: 'How does liquid stiffen the eardrum and reflect sound waves instead of transmitting them?',
    linkedCaseId: 'pcp_001_otitis',
  },
  {
    id: 'bacterial_vs_viral_cell',
    label: 'Bacterial Cell Wall vs. Viral Coat',
    domain: 'biology',
    plainHook: 'Why antibiotics clear bacterial ear infections yet cannot touch a plain viral cold.',
    deepQuestion: 'Which structural target exists on bacteria (peptidoglycan) but is absent on viruses?',
    linkedCaseId: 'pcp_001_otitis',
  },
  {
    id: 'immune_pyrexia',
    label: 'Immune Fever Cascade & Swelling',
    domain: 'biology',
    plainHook: 'How chemical messengers reset the brain’s thermostat during infection.',
    deepQuestion: 'Why does heart rate naturally speed up slightly with every degree of fever?',
    linkedCaseId: 'pcp_001_otitis',
  },
  {
    id: 'beta_lactam_pharmacology',
    label: 'Amoxicillin Dosing & Membrane Barriers',
    domain: 'chemistry',
    plainHook: 'Why oral amoxicillin reaches the middle ear via blood while ear drops stop at an intact drum.',
    deepQuestion: 'What affects the choice of antibiotic dose in adults?',
    linkedCaseId: 'pcp_001_otitis',
  },
  {
    id: 'antipyretic_masking',
    label: 'Antipyretic Kinetics & Masked Fevers',
    domain: 'chemistry',
    plainHook: 'How a 5:00 a.m. ibuprofen dose lowers temperature for hours without curing the cause.',
    deepQuestion: 'Why does checking medication timing prevent under-estimating infection severity?',
    linkedCaseId: 'pcp_001_otitis',
  },
];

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
    label: 'BP, Pulse & Adult Weight',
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
    interpretation_assists: 0,
    independent_exams: 0,
    ...overrides,
  };
}

function createDefaultConcept(overrides?: Partial<ConceptNodeState>): ConceptNodeState {
  return {
    depth: 'unseen',
    last_seen_at: null,
    stability_days: 7,
    deep_dive_explored: false,
    applied_count: 0,
    ...overrides,
  };
}

export function createDefaultPlayerState(): PlayerState {
  const skills: Record<string, SkillNodeState> = {};
  for (const meta of SKILL_TREE_CATALOG) {
    skills[meta.id] = createDefaultSkill();
  }
  const concepts: Record<string, ConceptNodeState> = {};
  for (const concept of CONCEPT_CATALOG) {
    concepts[concept.id] = createDefaultConcept();
  }
  return {
    skills,
    concepts,
    term_mastery: {},
    scaffolding_override: 'auto',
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

export function hydratePlayerState(
  parsed: Partial<PlayerState> | null | undefined,
): PlayerState {
  const fallback = createDefaultPlayerState();
  if (!parsed || typeof parsed !== 'object') return fallback;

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

  const mergedConcepts: Record<string, ConceptNodeState> = { ...fallback.concepts };
  if (parsed.concepts && typeof parsed.concepts === 'object') {
    for (const [id, value] of Object.entries(parsed.concepts)) {
      if (value && typeof value === 'object') {
        mergedConcepts[id] = {
          ...createDefaultConcept(),
          ...value,
        };
      }
    }
  }

  const mergedTermMastery: Record<string, TermMasteryEntry> = {};
  if (parsed.term_mastery && typeof parsed.term_mastery === 'object') {
    for (const [key, value] of Object.entries(parsed.term_mastery)) {
      if (value && typeof value === 'object') {
        mergedTermMastery[key.toLowerCase()] = {
          lookup_count: Number(value.lookup_count) || 0,
          last_clicked_at:
            typeof value.last_clicked_at === 'string' ? value.last_clicked_at : null,
          used_count: Number(value.used_count) || 0,
        };
      }
    }
  }

  const validOverride: ScaffoldingOverride =
    parsed.scaffolding_override === 'guided' ||
    parsed.scaffolding_override === 'freeform' ||
    parsed.scaffolding_override === 'auto'
      ? parsed.scaffolding_override
      : 'auto';

  return {
    reviewWords: Array.isArray(parsed.reviewWords) ? parsed.reviewWords : [],
    familiarWords: Array.isArray(parsed.familiarWords) ? parsed.familiarWords : [],
    learnedConcepts: Array.isArray(parsed.learnedConcepts) ? parsed.learnedConcepts : [],
    skills: mergedSkills,
    concepts: mergedConcepts,
    term_mastery: mergedTermMastery,
    scaffolding_override: validOverride,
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
    return hydratePlayerState(parsed);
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
    usedInterpretationAssist?: boolean;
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
  const nextIndependent =
    (current.independent_exams ?? 0) + (options.usedInterpretationAssist ? 0 : 1);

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
    interpretation_assists: current.interpretation_assists ?? 0,
    independent_exams: nextIndependent,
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

export function recordInterpretationAssist(
  state: PlayerState,
  skillId: string,
): PlayerState {
  const current = state.skills[skillId] ?? createDefaultSkill();
  const updatedSkill: SkillNodeState = {
    ...current,
    interpretation_assists: (current.interpretation_assists ?? 0) + 1,
    last_practiced_at: new Date().toISOString(),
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
  return recordTermLookup(state, termEntry);
}

export function recordTermLookup(
  state: PlayerState,
  termEntry: GlossaryTerm,
): PlayerState {
  const nowIso = new Date().toISOString();
  const key = termEntry.term.toLowerCase();
  const existing = state.term_mastery[key] ?? {
    lookup_count: 0,
    last_clicked_at: null,
    used_count: 0,
  };

  const nextMastery: Record<string, TermMasteryEntry> = {
    ...state.term_mastery,
    [key]: {
      ...existing,
      lookup_count: existing.lookup_count + 1,
      last_clicked_at: nowIso,
    },
  };

  // Move looked-up term to the front of pocket_glossary ("Recently looked up")
  const filtered = state.pocket_glossary.filter(
    (item) => item.term.toLowerCase() !== key,
  );
  const nextGlossary = [
    {
      term: termEntry.term,
      plain_english: termEntry.plain_english,
      roots: termEntry.roots,
      collected_at: nowIso,
    },
    ...filtered,
  ].slice(0, 60);

  const nextState: PlayerState = {
    ...state,
    term_mastery: nextMastery,
    pocket_glossary: nextGlossary,
  };
  savePlayerState(nextState);
  return nextState;
}

export function recordTermUsage(
  state: PlayerState,
  terms: GlossaryTerm[],
): PlayerState {
  if (!terms.length) return state;
  let next = state;
  const nextMastery: Record<string, TermMasteryEntry> = { ...state.term_mastery };
  const conceptsToApply: string[] = [];

  for (const t of terms) {
    const key = t.term.toLowerCase();
    const existing = nextMastery[key] ?? {
      lookup_count: 0,
      last_clicked_at: null,
      used_count: 0,
    };
    nextMastery[key] = {
      ...existing,
      used_count: existing.used_count + 1,
    };
    if (t.concept_id) {
      conceptsToApply.push(t.concept_id);
    }
  }

  next = {
    ...next,
    term_mastery: nextMastery,
  };

  if (conceptsToApply.length > 0) {
    next = recordConceptsBatch(next, Array.from(new Set(conceptsToApply)), 'applied');
  } else {
    savePlayerState(next);
  }
  return next;
}

export function getFadedTermKeys(state: PlayerState): Set<string> {
  const faded = new Set<string>();
  for (const [key, entry] of Object.entries(state.term_mastery || {})) {
    if (entry.used_count >= 1) {
      faded.add(key.toLowerCase());
    }
  }
  return faded;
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

export function masteredVisit(v: CompletedCaseSummary) {
  return !!(v.planMatched && v.diagnosis_matched && !v.missed_checks.length &&
    v.practice?.some(s=>s.done&&!s.assisted));
}

export function recordCompletedCase(
  state: PlayerState,
  summary: CompletedCaseSummary,
): PlayerState {
  // Keep recent history plus one qualifying visit per mastered case.
  const seen=new Set<string>();
  const completed_cases=[summary,...state.completed_cases].filter((v,i)=>{
    const keep=masteredVisit(v) && !seen.has(v.case_id);
    if(keep)seen.add(v.case_id);
    return i<20 || keep;
  });
  const nextState={...state,completed_cases};
  savePlayerState(nextState);
  return nextState;
}

export function recordConceptDepth(
  state: PlayerState,
  conceptId: string,
  targetDepth: ConceptDepth,
): PlayerState {
  const nowIso = new Date().toISOString();
  const current = state.concepts[conceptId] ?? createDefaultConcept();
  const currentRank = CONCEPT_DEPTH_RANK[current.depth];
  const targetRank = CONCEPT_DEPTH_RANK[targetDepth];
  const nextDepth: ConceptDepth = targetRank > currentRank ? targetDepth : current.depth;

  const updated: ConceptNodeState = {
    depth: nextDepth,
    last_seen_at: nowIso,
    stability_days:
      targetDepth === 'applied'
        ? Math.min(45, Math.round((current.stability_days || 7) * 1.6))
        : targetDepth === 'deep_dive'
          ? Math.max(current.stability_days || 7, 14)
          : Math.max(current.stability_days || 7, 7),
    deep_dive_explored:
      current.deep_dive_explored ||
      targetDepth === 'deep_dive' ||
      targetDepth === 'applied',
    applied_count:
      targetDepth === 'applied' ? current.applied_count + 1 : current.applied_count,
  };

  const nextState: PlayerState = {
    ...state,
    concepts: {
      ...state.concepts,
      [conceptId]: updated,
    },
  };
  savePlayerState(nextState);
  return nextState;
}

export function recordConceptsBatch(
  state: PlayerState,
  conceptIds: string[],
  targetDepth: ConceptDepth,
): PlayerState {
  let next = state;
  for (const id of conceptIds) {
    next = recordConceptDepth(next, id, targetDepth);
  }
  return next;
}

export function setScaffoldingOverride(
  state: PlayerState,
  override: ScaffoldingOverride,
): PlayerState {
  const nextState: PlayerState = {
    ...state,
    scaffolding_override: override,
  };
  savePlayerState(nextState);
  return nextState;
}

export function resetPlayerState(): PlayerState {
  const fresh = createDefaultPlayerState();
  savePlayerState(fresh);
  return fresh;
}


// A returning player may already have level 2 skills or outstanding refreshers.
// The introductory visits teach the reasoning before asking for independent recall.
export function isTeachingVisit(caseId: string) {
  return caseId === 'pcp_001_otitis' || caseId === 'pcp_002_strep';
}
