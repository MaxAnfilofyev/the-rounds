export const supported = ["fatigue", "flushed", "guard-right-ear", "guard-throat", "labored-breathing", "normal", "pink-eyes-right-crusting", "right-knee-enlargement", "right-shin-inflammation", "runny-nose", "tissue"];
// A blank contract, never a copy of a patient's chart.
export const effects = ['ear','throat','inhaler','elevate','drink','eyes','rest','knee','splint','observe'];
export const sections = {
  care: 'Choose care.effect (' + effects.join(', ') + ') and write the action, patient replies, simulated minutes and reassessment. Check the response against the history. For no observable response, replace care with { deferred: "reason" }. See docs/CASE_AUTHORING.md.',
  intake:
    'Set the title, room, patient identity, starting disclosures, symptoms, vital signs, learning goals and time budget.',
  patient:
    'Write the patient greeting, persona, vocabulary, history limits, offline answers and clues. Verify the voice and shared 3D avatar are suitable.',
  companion:
    'Choose a caregiver or mark absent. Check relationship, independent knowledge, questions, responses and pronouns.',
  team: 'Write the chart note, pharmacist, assistant and ICU nurse prompts. Check availability, delegation, boundaries and offline replies.',
  chen: 'Write the attending introduction, coaching questions, progressive hints, missing checks and plan feedback without revealing the answer.',
  noor: 'Write four science topics, keywords, explanations and next questions. Check glossary terms and the comparative diagram.',
  exam: 'Set appearance.signs (' + supported.join(', ') + '). Explain visible and nonvisual findings in appearance.review. Verify on the model from both sides. Check each body area, laterality, positive and negative findings, case image, sounds, tools, reactions, chart text, rationale and time cost.',
  orders:
    'Reconcile available orders, lab results, medication choices, delegation, bundles and distractors with the case.',
  scoring:
    'Check diagnosis aliases, competing diagnoses, correct plan, objective evidence, red flags and debrief. Test a correct and a missed path.',
  review:
    'Review clinical accuracy, consistency, privacy, asset rights and browser behavior. Confirm no old patient facts remain.',
};
const prompt = (id) => ({
  id: id + '_1',
  label: '',
  question: '',
  keywords: [''],
  response: '',
  clue_tag: '',
});
function contact(id, role, availability) {
  const note = availability === 'notes_only';
  return {
    id,
    role,
    name: '',
    availability,
    availability_label: '',
    language_register: ['patient_leo', 'mom_elena'].includes(id) ? 'lay' : 'clinical',
    greeting: '',
    static_note: note ? '' : null,
    persona_prompt: note ? null : '',
    fallback_reply: note ? null : '',
    knows: [''],
    does_not_know: [''],
    can_do: [''],
    cannot_do: [''],
    suggested_prompts: note ? [] : [prompt(id)],
  };
}
function tool(tool_id, label, vital_keys = []) {
  return {
    tool_id,
    label,
    category: vital_keys.length ? 'vitals' : 'exam',
    time_cost_minutes: 1,
    placement_micro_step: '',
    patient_specific_rationale: '',
    level_2_prompt: '',
    required_terms: [''],
    accepted_plain_keywords: [''],
    mastery_threshold_cases: 2,
    finding_summary: '',
    finding_detail: '',
    status: 'info',
    vital_keys,
  };
}
const staff = () => ({
  greeting: '',
  persona: '',
  fallback: '',
  prompts: [{ label: '', question: '' }],
});
const sound = (heart) => ({
  file: '',
  baseline_comparison: heart ? 'synth:heart_85bpm_baseline' : 'synth:vesicular_baseline',
  label: '',
  patient_description: '',
  baseline_description: heart ? 'Regular resting example at 85 bpm.' : 'Soft breath in and a shorter, quieter breath out.',
});
const plate = () => ({ label: '', subtitle: '', nodes: [''] });
export function blank(id) {
  const gates = [
    tool('inspection_general', 'Focused examination'),
    tool('vitals_temp', 'Temperature', ['temp']),
    tool('vitals_bp', 'Vital signs', ['bp', 'hr', 'rr', 'spo2', 'weight']),
    tool('stethoscope', 'Auscultation'),
  ];
  return {
    case_id: id,
    care: { effect: '', label: '', action: '', intro: '', minutes: 0, during: '', response: '', recheck: '' },
    appearance: { signs: [''], review: '' },
    title: '',
    subtitle: '',
    stage: 1,
    specialty: 'primary_care',
    assistant_tier: 'none_solo',
    entry_mode: 'fresh_intake',
    budget: { time_minutes: 20, max_questions: null, test_cost_cap: null },
    delivery: {
      shortLabel: '',
      steps: ['', '', ''],
      companion: true,
      staff: { attending_chen: staff(), ma_jordan: staff(), icu_priya: staff() },
      science: ['physics', 'anatomy', 'biology', 'chemistry'].map((domain) => ({
        domain,
        label: '',
        question: '',
        explanation: '',
        keywords: [''],
      })),
      exam: { area: '', patientDescription: '', finding: '', reaction: '', otherAreas: {} },
      orders: {},
      acceptedDiagnoses: [''],
      excludedDiagnoses: [],
      ideas: [{ label: '', suggestedTest: '' }],
      planFeedback: '',
      review: Object.fromEntries(Object.keys(sections).map((k) => [k, false])),
    },
    patient: {
      name: '',
      age: -1,
      pronouns: '',
      sex_gender: '',
      status: 'responsive',
      chief_complaint: '',
      pain_level: -1,
      pain_description: '',
      known_at_start: {
        name: true,
        age: true,
        sex_gender: true,
        race_ethnicity: false,
        chief_complaint: true,
      },
      unknown_placeholders: {
        name: 'Unknown',
        age: 'Unknown',
        sex_gender: 'Unknown',
        chief_complaint: 'Ask the patient',
      },
      interview_behavior: ['omits_until_asked'],
      vitals: { temp: '', hr: '', bp: '', rr: '', spo2: '', weight: '' },
    },
    contacts: [
      contact('patient_leo', 'Patient', 'in_person'),
      contact('mom_elena', '', 'in_person'),
      contact('pharm_samir', 'Pharmacist', 'text_page'),
      contact('rn_chloe', 'Triage nurse', 'notes_only'),
    ],
    sensory_media: {
      patient_visual: null,
      patient_visual_alt: '',
      bedside_cues: [{ id: 'cue_1', label: '', clinical_note: '' }],
      exam_overlays: {},
      auscultation_audio: { lungs: sound(false), heart: sound(true) },
    },
    suggested_starter_tray: gates.map((g) => g.tool_id),
    catalog_available: gates.map((g) => g.tool_id),
    rx_options: [{ id: 'rx_1', name: '', category: 'medication', detail: '', appropriate: false }],
    order_sets: [],
    tool_mastery_gates: gates,
    delegated_handoffs: [],
    wild_goose_chase_defaults: '',
    wild_goose_options: [],
    optional_deep_dive: { title: '', subtitle: '', concept_ids: [] },
    glossary_terms: [{ term: '', plain_english: '', roots: '' }],
    soap_ground_truth: {
      subjective_key_clues: [''],
      objective_key_clues: [''],
      diagnosis: '',
      differentials: [{ condition: '', rule_out_reason: '' }],
      optimal_next_test: '',
      optimal_next_test_options: [''],
      plan: { category: 'medication', details: '' },
    },
    second_opinion_nudge: {
      trigger_if_missed_tool: 'inspection_general',
      secondary_missed_tool: 'vitals_temp',
      nudge_message: '',
    },
    svg_debrief: { title: '', caption: '', left_panel: plate(), right_panel: plate() },
    debrief_known_vs_untested: { known_proved: [''], untested_missing_check: '' },
    socratic_hints: ['', '', '', '', ''],
  };
}
