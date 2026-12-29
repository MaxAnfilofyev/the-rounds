import {CASE_REGISTRY} from '../data/caseRegistry';
import type {
  CaseContact,
  CaseFile,
  ChartFinding,
  ContactDialogPrompt,
  ToolMasteryGate,
} from '../types/rounds';

/**
 * Matches a free-text question against a contact's clinical prompt bank.
 * Preserves realistic clinic interview behavior (lay phrasing, omits until asked).
 */
export function applyTerminologyCoaching(
  contact: CaseContact,
  question: string,
  baseReply: string,
  uiStage: 1 | 2 | 3 = 1,
): string {
  // Only clinical colleagues adjust expectations toward medical terminology
  if (contact.language_register !== 'clinical') return baseReply;
  const low = question.toLowerCase();

  const clinicalChecks: { plain: string[]; term: string; mirror: string; clarify: string }[] = [
    {
      plain: ['ear pain', 'earache', 'ear hurts', 'sore ear'],
      term: 'otalgia',
      mirror: ' (we often chart ear pain as otalgia)',
      clarify: ' Quick clinical check—which side is the otalgia on, and is it acute?',
    },
    {
      plain: ['fever medicine', 'pain medicine', 'tylenol', 'motrin', 'advil'],
      term: 'antipyretic',
      mirror: ' (antipyretic/analgesia)',
      clarify: ' Next page, note the exact antipyretic dose and timing.',
    },
    {
      plain: ['eardrum', 'ear drum'],
      term: 'tympanic membrane',
      mirror: ' (tympanic membrane)',
      clarify: ' Specify whether the tympanic membrane is intact, bulging, or erythematous.',
    },
    {
      plain: ['fluid leaking', 'ear leaking', 'pus coming out', 'drainage'],
      term: 'otorrhea',
      mirror: ' (otorrhea)',
      clarify: ' Clarify whether otorrhea is present so we know if topical drops can reach the middle ear.',
    },
    {
      plain: ['no allergies', 'not allergic'],
      term: 'nkda',
      mirror: ' (NKDA)',
      clarify: ' Confirm NKDA and weight in kg before final dosing.',
    },
  ];

  for (const check of clinicalChecks) {
    const usedPlain = check.plain.some((p) => low.includes(p));
    const usedClinical = low.includes(check.term);
    if (usedPlain && !usedClinical) {
      if (uiStage === 1) {
        return `${baseReply}${check.mirror}`;
      }
      if (uiStage === 2) {
        return `${baseReply}${check.clarify}`;
      }
      return `${baseReply} For future handoffs, try using concise terms like "${check.term}" with laterality and weight.`;
    }
  }
  return baseReply;
}

export function resolveContactReply(
  contact: CaseContact,
  question: string,
  uiStage: 1 | 2 | 3 = 1,
): { reply: string; clueTag?: string; timeCost: number; matchedPrompt?: ContactDialogPrompt } {
  const normalized = question.toLowerCase();
  const prompts = contact.suggested_prompts ?? [];

  let bestPrompt: ContactDialogPrompt | undefined;
  let bestScore = 0;

  for (const prompt of prompts) {
    let score = 0;
    for (const kw of prompt.keywords) {
      if (normalized.includes(kw.toLowerCase())) {
        score += kw.length > 4 ? 2 : 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestPrompt = prompt;
    }
  }

  const defaultCost = contact.availability === 'text_page' ? (contact.page_cost_minutes ?? 2) : 1;

  if (bestPrompt && bestScore > 0) {
    return {
      reply: applyTerminologyCoaching(contact, question, bestPrompt.response, uiStage),
      clueTag: bestPrompt.clue_tag,
      timeCost: bestPrompt.time_cost_minutes ?? defaultCost,
      matchedPrompt: bestPrompt,
    };
  }

  const fallback =
    contact.fallback_reply ??
    "I'm not sure about that detail—feel free to ask me about the symptoms, timeline, or medicines.";

  return {
    reply: applyTerminologyCoaching(contact, question, fallback, uiStage),
    timeCost: defaultCost,
  };
}

/**
 * Evaluates Marina's Level 2 / Refresher clinical rationale.
 * Plain English passes initially while surfacing matched clinical terms.
 */
export function evaluateToolRationale(
  gate: ToolMasteryGate,
  answerText: string,
): {
  passed: boolean;
  matchedClinicalTerms: string[];
  feedback: string;
} {
  const cleaned = answerText.trim().toLowerCase();
  if (cleaned.length < 10) {
    return {
      passed: false,
      matchedClinicalTerms: [],
      feedback:
        'Give me one concrete sentence linking this check to the patient right now—plain English is completely fine.',
    };
  }

  const matchedClinicalTerms = gate.required_terms.filter((term) =>
    cleaned.includes(term.toLowerCase()),
  );
  const matchedPlain = gate.accepted_plain_keywords.some((kw) =>
    cleaned.includes(kw.toLowerCase()),
  );

  if (matchedClinicalTerms.length > 0 || matchedPlain) {
    const suggestedTermNote =
      matchedClinicalTerms.length > 0
        ? `Nice clinical precision weaving in ${matchedClinicalTerms.join(', ')}.`
        : `Clear plain-English reasoning! Next time you chart it, notice how clinicians shorthand that with terms like ${gate.required_terms.join(' or ')}.`;

    return {
      passed: true,
      matchedClinicalTerms,
      feedback: `${suggestedTermNote} Go ahead and record the exam.`,
    };
  }

  return {
    passed: false,
    matchedClinicalTerms: [],
    feedback: `Tie your reasoning back to the current presentation—for example, think about what this check rules in or rules out (${gate.required_terms.join(', ')}).`,
  };
}

/**
 * Context-aware Socratic Attending mentor:
 * Never hands over the diagnosis early; always anchors nudges to actual chart state.
 */
export function generateSocraticReply(
  caseFile: CaseFile,
  userQuestion: string,
  context: {
    findings: ChartFinding[];
    pinnedClues: string[];
    readTriageNote: boolean;
    talkedToMom: boolean;
    talkedToPharmacist: boolean;
    checkedCuesCount: number;
  },
): string {
  const q = userQuestion.toLowerCase();
  if(caseFile.case_id!=='pcp_001_otitis'){
    const hints=caseFile.socratic_hints;
    if(caseFile.delivery && !/next|test|exam|treat|plan|medicine|prescri|diagnos|history|check|hint|help/.test(q))return caseFile.delivery.staff.attending_chen.fallback;
    const index=/treat|plan|medicine|prescri/.test(q)?4:!context.pinnedClues.length&&!context.findings.length?0:!context.findings.some(f=>f.toolId==='inspection_general')?1:!context.findings.some(f=>f.toolId==='vitals_temp')?2:3;
    return hints[index]??hints.at(-1)??'Which finding would change your next step?';
  }
  const hasTemp = context.findings.some((f) => f.toolId === 'vitals_temp');
  const hasBp = context.findings.some((f) => f.toolId === 'vitals_bp');
  const hasOtoscope = context.findings.some((f) => f.toolId === 'otoscope');
  const hasInspection = context.findings.some((f) => f.toolId === 'inspection_general');

  // Direct request for the answer -> Socratic deflection anchored to chart clues
  if (
    q.includes('diagnosis') ||
    q.includes('what does he have') ||
    q.includes('is it') ||
    q.includes('tell me') ||
    q.includes('answer')
  ) {
    if (!hasOtoscope) {
      return 'I will not spoil the call before you look directly at the anatomy. Right now your chart still lacks an otoscopic view—compare her healthy ear to the sore side first, and tell me what shifts your differential.';
    }
    if (!hasTemp) {
      return 'You have seen the right tympanic membrane—bulging, erythematous, with fluid behind it—but we still do not have a temperature on record. Grab her temperature and check what Elena gave at home before naming your final assessment.';
    }
    return 'Look at the triad already in your chart: a post-viral timeline, fever despite morning ibuprofen, and a bulging erythematous right tympanic membrane contrasted against a normal pearly left drum. Name the space behind that drum and rank what you can safely rule out.';
  }

  // Questions about antibiotics / plan / ear drops
  if (
    q.includes('antibiotic') ||
    q.includes('amoxicillin') ||
    q.includes('plan') ||
    q.includes('treat') ||
    q.includes('drop') ||
    q.includes('watchful')
  ) {
    if (!hasOtoscope) {
      return 'Hold off on choosing drops versus oral therapy until you inspect the canal and tympanic membrane. Drops cannot cross an intact drum!';
    }
    if (!hasBp) {
      return 'Before finalizing any adult medication plan, check your Objective strip—do you have Leah’s weight in kilograms and baseline vitals yet?';
    }
    if (!context.talkedToMom) {
      return 'Before prescribing, have you verified drug allergies and whether Elena already gave pain medicine this morning? Check in with Elena in Comms & People.';
    }
    if (!context.talkedToPharmacist) {
      return 'You have confirmed NKDA and a 59.0 kg weight. If you want to verify adult amoxicillin dosing or watchful-waiting criteria for a 22-year-old, try paging Samir Patel, PharmD in Comms & People.';
    }
    return 'You have the key safety anchors: analgesia starts immediately, NKDA and 59.0 kg are confirmed, and Samir’s page outlines both oral amoxicillin and shared-decision watchful waiting with a 48h safety net. Which fits Leah’s fever and 36h otalgia best?';
  }

  // Questions about what to do next / hint
  if (!hasTemp && !hasOtoscope && !hasInspection) {
    return caseFile.socratic_hints[0];
  }
  if (!context.talkedToMom) {
    return caseFile.socratic_hints[1];
  }
  if (!hasOtoscope) {
    return caseFile.socratic_hints[2];
  }
  if (!hasBp) {
    return caseFile.socratic_hints[4];
  }
  return caseFile.socratic_hints[3];
}

/**
 * Matches free-form plain-English or clinical diagnoses for Case #1
 * (Right Acute Otitis Media) while rejecting outer-ear mimics.
 */
export function matchesOtitisMediaFreeform(text: string | undefined): boolean {
  if (!text) return false;
  const low = text.toLowerCase();
  if (
    low.includes('externa') ||
    low.includes('swimmer') ||
    low.includes('outer ear') ||
    low.includes('mastoid')
  ) {
    return false;
  }
  return (
    low.includes('otitis media') ||
    low.includes('aom') ||
    low.includes('middle ear') ||
    low.includes('ear infection') ||
    low.includes('eardrum infection') ||
    low.includes('fluid behind') ||
    low.includes('inner ear infection')
  );
}

/**
 * Matches free-form diagnosis text against the active case's ground-truth diagnosis.
 */
export function matchesCaseDiagnosis(
  caseId: string,
  text: string | undefined,
): boolean {
  if (!text) return false;
  const file=CASE_REGISTRY[caseId];
  const normalize=(s:string)=>s.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  if(file?.delivery){
    const answer=normalize(text);
    return !file.delivery.excludedDiagnoses.some(d=>normalize(d)===answer)
      && [file.soap_ground_truth.diagnosis,...file.delivery.acceptedDiagnoses].some(d=>normalize(d)===answer);
  }
  if (caseId === 'pcp_001_otitis') {
    return matchesOtitisMediaFreeform(text);
  }
  const low = text.toLowerCase();
  const aliases: Record<string, string[]> = {
    pcp_003_asthma: ['asthma', 'asthma exacerbation', 'acute asthma', 'asthma attack', 'asthma flare'],
    pcp_004_cellulitis: ['cellulitis', 'nonpurulent cellulitis', 'leg cellulitis', 'right leg cellulitis'],
    pcp_006_conjunctivitis: ['bacterial conjunctivitis', 'bacterial pink eye'],
    pcp_007_pneumonia: ['pneumonia', 'cap', 'community acquired pneumonia', 'right lower lobe pneumonia', 'rll pneumonia'],
  };
  if (aliases[caseId]) {
    const primary = file.soap_ground_truth.differentials.find(d => d.is_primary);
    return [...aliases[caseId], file.soap_ground_truth.diagnosis, primary?.condition ?? '']
      .some(label => label && normalize(label) === normalize(text));
  }
  if (caseId === 'pcp_005_uti') {
    return /\b(cystitis|uti|urinary tract infection|bladder infection)\b/.test(low)
      && !/\b(pyelo\w*|complicated|upper|kidney|not)\b/.test(low);
  }
  if (caseId === 'pcp_002_strep') {
    if (low.includes('viral') || low.includes('mono') || low.includes('abscess')) {
      return false;
    }
    return (
      low.includes('strep') ||
      low.includes('streptococ') ||
      low.includes('gas ') ||
      low.includes('bacterial pharyng') ||
      low.includes('pharyngitis') ||
      low.includes('tonsillitis')
    );
  }
  return false;
}

