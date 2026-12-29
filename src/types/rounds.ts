export type Specialty =
  | 'primary_care'
  | 'urgent_care'
  | 'dental'
  | 'orthopedics'
  | 'neurology'
  | 'pathology'
  | 'er'
  | 'icu';

export type AssistantTier =
  | 'none_solo'
  | 'medical_assistant'
  | 'er_nurse'
  | 'icu_nurse';

export type EntryMode =
  | 'fresh_intake'
  | 'icu_handoff'
  | 'specialty_consult_history';

export type InterviewBehavior =
  | 'vague_timeline'
  | 'lay_phrasing'
  | 'omits_until_asked'
  | 'unreliable_recall';

export type ContactAvailability = 'in_person' | 'text_page' | 'notes_only';

export type PlanCategory =
  | 'reassurance'
  | 'watchful_waiting'
  | 'medication'
  | 'follow_up'
  | 'referral'
  | 'stabilization';

export interface ContactDialogPrompt {
  id: string;
  label: string;
  question: string;
  keywords: string[];
  response: string;
  clue_tag?: string;
  time_cost_minutes?: number;
}

export type LanguageRegister = 'nonverbal' | 'child' | 'lay' | 'clinical';

export type ContactResponsiveness = 'responsive' | 'nonverbal_infant' | 'unresponsive';

export interface ContactReliability {
  completeness: 'full' | 'partial' | 'minimal';
  accuracy: 'accurate' | 'mostly' | 'unreliable';
  distortions?: string[];
}

export interface StageExpectations {
  stage_1: string;
  stage_2: string;
  stage_3: string;
}

export interface CaseContact {
  id: string;
  name: string;
  role: string;
  availability: ContactAvailability;
  availability_label: string;
  persona_prompt: string | null;
  static_note: string | null;
  note_timestamp?: string;
  greeting?: string;
  page_cost_minutes?: number;
  fallback_reply?: string;
  suggested_prompts?: ContactDialogPrompt[];
  knows?: string[];
  does_not_know?: string[];
  can_do?: string[];
  cannot_do?: string[];
  reliability?: ContactReliability;
  language_register?: LanguageRegister;
  responsiveness?: ContactResponsiveness;
  speaks_for?: string;
  terminology_expectation?: StageExpectations;
  disclosure_by_stage?: StageExpectations;
}

export interface ToolMasteryGate {
  tool_id: string;
  label: string;
  category: 'vitals' | 'exam' | 'sensory';
  time_cost_minutes: number;
  placement_micro_step: string;
  patient_specific_rationale: string;
  level_2_prompt: string;
  required_terms: string[];
  accepted_plain_keywords: string[];
  mastery_threshold_cases: number;
  finding_summary: string;
  finding_detail: string;
  status: 'normal' | 'abnormal' | 'info';
  vital_keys?: string[];
}

export interface GlossaryReferenceLink {
  label: string;
  url: string;
}

export interface GlossaryTerm {
  term: string;
  plain_english: string;
  roots: string;
  concept_id?: string;
  references?: GlossaryReferenceLink[];
}

export interface DifferentialOption {
  condition: string;
  rule_out_reason: string;
  is_primary?: boolean;
}

export interface OrderSetDefinition {
  id: string;
  name: string;
  includes: string[];
  time_cost_minutes: number;
}

export interface DelegatedHandoff {
  role: string;
  summary_note: string;
  reliability: 'clear_objective' | 'subjective_rushed';
  flaw_type: null | 'incomplete_scope' | 'ambiguous_handoff' | 'anchoring_trap';
  hidden_reality: string;
}

export interface CaseDelivery {
 shortLabel:string;
 steps:[string,string,string];
 companion:boolean;
 staff: Record<string,{greeting:string;persona:string;fallback:string;prompts:{label:string;question:string}[]}>;
 science:{domain:ConceptDomain;label:string;question:string;explanation:string;keywords:string[]}[];
 exam:{area:string;patientDescription:string;finding:string;reaction:string;otherAreas:Record<string,string>};
 orders:Record<string,{summary:string;detail:string;status:'normal'|'abnormal'|'info'}>;
 acceptedDiagnoses:string[];
 excludedDiagnoses:string[];
 ideas:{label:string;suggestedTest:string}[];
 planFeedback:string;
 review:Record<string,boolean>;
}
export interface CaseFile {
  care: { effect: string; label: string; action: string; intro: string; minutes: number;
    during: string; response: string; recheck: string; pain?: number; rx?: string } | { deferred: string };
  appearance: { signs: string[]; review: string };
  delivery?:CaseDelivery;
  case_id: string;
  title: string;
  subtitle: string;
  stage: 1 | 2 | 3 | 4;
  specialty: Specialty;
  assistant_tier: AssistantTier;
  entry_mode: EntryMode;
  budget: {
    time_minutes: number;
    max_questions: number | null;
    test_cost_cap: number | null;
  };
  patient: {
    name: string;
    age: number;
    body?: 'older-adult';
    voice_rate?: number;
    pronouns: string;
    sex_gender?: string;
    race_ethnicity?: string | null;
    status: 'responsive' | 'unresponsive';
    chief_complaint: string;
    pain_level?: number;
    pain_description?: string;
    known_at_start?: {
      name: boolean;
      age: boolean;
      sex_gender: boolean;
      race_ethnicity?: boolean;
      chief_complaint: boolean;
    };
    unknown_placeholders?: {
      name?: string;
      age?: string;
      sex_gender?: string;
      chief_complaint?: string;
    };
    interview_behavior: InterviewBehavior[];
    vitals: Record<string, string>;
  };
  contacts: CaseContact[];
  prior_record?: {
    hospital_day: number | null;
    prior_treatments_tried: {
      intervention: string;
      outcome: 'helped_briefly' | 'no_relief' | 'worsened' | 'adverse_effect';
    }[];
    historical_vitals_series: Record<string, string>[];
    prior_imaging_refs: string[];
    decompensation_trigger: string | null;
  };
  sensory_media: {
    abdominal_exam?: {
      listen: string;
      percuss: string;
      consent?: string;
      palpation?: Record<string, {label:string; finding:string; reply:string; discomfort:boolean}>;
    };
    patient_visual: string | null;
    patient_visual_alt: string;
    bedside_cues: {
      id: string;
      label: string;
      clinical_note: string;
    }[];
    exam_overlays: Record<string, string>;
    auscultation_audio: Record<
      string,
      {
        file: string;
        baseline_comparison: string;
        label: string;
        patient_description: string;
        baseline_description: string;
      }
    >;
  };
  suggested_starter_tray: string[];
  catalog_available: string[];
  rx_options: {
    id: string;
    name: string;
    category: PlanCategory;
    detail: string;
    appropriate: boolean;
  }[];
  order_sets: OrderSetDefinition[];
  tool_mastery_gates: ToolMasteryGate[];
  delegated_handoffs: DelegatedHandoff[];
  wild_goose_chase_defaults: string;
  wild_goose_options: {
    id: string;
    label: string;
    time_cost_minutes: number;
    finding: string;
  }[];
  glossary_terms: GlossaryTerm[];
  soap_ground_truth: {
    subjective_key_clues: string[];
    objective_key_clues: string[];
    diagnosis: string;
    differentials: DifferentialOption[];
    optimal_next_test: string;
    optimal_next_test_options: string[];
    plan: {
      category: PlanCategory;
      details: string;
    };
  };
  second_opinion_nudge: {
    trigger_if_missed_tool: string;
    secondary_missed_tool?: string;
    nudge_message: string;
  };
  svg_debrief: {
    title: string;
    caption: string;
    illustration_image?: string;
    illustration_alt?: string;
    left_panel: {
      label: string;
      subtitle: string;
      nodes: string[];
    };
    right_panel: {
      label: string;
      subtitle: string;
      nodes: string[];
    };
  };
  optional_deep_dive?: {
    title: string;
    subtitle: string;
    concept_ids: string[];
    physics_model?: {
      concept_id: string;
      title: string;
      prompt: string;
      takeaway: string;
    };
    bio_chem_model?: {
      concept_id: string;
      title: string;
      prompt: string;
      takeaway: string;
    };
  };
  debrief_known_vs_untested: {
    known_proved: string[];
    untested_missing_check: string;
  };
  socratic_hints: string[];
}

export type ConceptDomain = 'anatomy' | 'biology' | 'chemistry' | 'physics';

export type ConceptDepth = 'unseen' | 'intuition' | 'deep_dive' | 'applied';

export type ScaffoldingOverride = 'auto' | 'guided' | 'freeform';

export interface ConceptNodeState {
  depth: ConceptDepth;
  last_seen_at: string | null;
  stability_days: number;
  deep_dive_explored: boolean;
  applied_count: number;
}

export interface SkillNodeState {
  level: 1 | 2 | 3;
  effective_level: 1 | 2 | 3;
  rationale_passes: number;
  terms_used: string[];
  last_practiced_at: string | null;
  stability_days: number;
  delegation_unlocked: boolean;
  refresher_reason: string | null;
  interpretation_assists?: number;
  independent_exams?: number;
}

export interface PocketGlossaryEntry {
  term: string;
  plain_english: string;
  roots: string;
  collected_at: string;
}

export type PracticeRecord = { id: string; skill: string; done: boolean; assisted: boolean };
export interface CompletedCaseSummary {
  planMatched?: boolean;
  practice?: PracticeRecord[];
  decisions?: string[];
  case_id: string;
  completed_at: string;
  diagnosis_matched: boolean;
  missed_checks: string[];
  minutes_used: number;
}

export interface TermMasteryEntry {
  lookup_count: number;
  last_clicked_at: string | null;
  used_count: number;
}

export interface PlayerState {
  reviewWords?: string[];
  familiarWords?: string[];
  learnedConcepts?: string[];
  skills: Record<string, SkillNodeState>;
  concepts: Record<string, ConceptNodeState>;
  term_mastery: Record<string, TermMasteryEntry>;
  scaffolding_override: ScaffoldingOverride;
  pinned_quick_tools: string[];
  custom_order_sets: OrderSetDefinition[];
  pocket_glossary: PocketGlossaryEntry[];
  completed_cases: CompletedCaseSummary[];
}

export interface ChatMessage {
  id: string;
  sender: 'player' | 'contact' | 'system';
  authorName: string;
  text: string;
  timestamp: string;
  clueTag?: string;
  pinnedToSoap?: boolean;
}

export interface AttendingMessage {
  id: string;
  sender: 'attending' | 'player';
  text: string;
  timestamp: string;
  tag?: 'guidance' | 'refresher' | 'mastery' | 'socratic';
}

export interface ChartFinding {
  toolId: string;
  label: string;
  summary: string;
  detail: string;
  status: 'normal' | 'abnormal' | 'info';
  measuredAtMin: number;
  isWildGoose?: boolean;
}

export interface DifferentialDraft {
  id: string;
  condition: string;
  status: 'active' | 'ruled_out';
  howToTest?: string;
  ruleOutReason?: string;
}

export interface SoapDraft {
  subjectivePinned: string[];
  subjectiveNotes: string;
  differentials: DifferentialDraft[];
  confidence: 'hunch' | 'firm_call';
  tieBreakerTest: string;
  planCategory: PlanCategory | '';
  selectedRxIds: string[];
  planNotes: string;
}
