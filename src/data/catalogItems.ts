export type CatalogCategory = 'exams' | 'labs' | 'imaging' | 'rx';

export interface CatalogItem {
  id: string;
  shortLabel: string;
  label: string;
  category: CatalogCategory;
  minStage: 1 | 2 | 3;
  timeCostMinutes: number;
  description: string;
  /** Result shown when ordered in Stage 2+ Labs/Imaging or Rx */
  orderResult?: {
    summary: string;
    detail: string;
    status: 'normal' | 'abnormal' | 'info';
  };
  /** Links to Case #1 rx_options id when category === 'rx' */
  rxId?: string;
}

export interface TeamMemberChip {
  id: string;
  shortRole: string;
  name: string;
  availability: 'live' | 'paged' | 'notes_only';
  availabilityLabel: string;
  caveat: string;
  canDelegate: boolean;
}

export const TEAM_DELEGATION_ROSTER: TeamMemberChip[] = [
  {
    id: 'team_ma',
    shortRole: 'MA',
    name: 'Jordan (Medical Assistant)',
    availability: 'live',
    availabilityLabel: 'Live',
    caveat: 'Handles routine vitals & literal orders; watch for incomplete scope.',
    canDelegate: true,
  },
  {
    id: 'team_er_rn',
    shortRole: 'ER RN',
    name: 'Devon, RN (Shift Nurse)',
    availability: 'live',
    availabilityLabel: 'Live',
    caveat: 'Fast parallel labs & meds; may anchor on initial triage label under pressure.',
    canDelegate: true,
  },
  {
    id: 'team_icu_rn',
    shortRole: 'ICU RN',
    name: 'Priya, CCRN (ICU Nurse)',
    availability: 'paged',
    availabilityLabel: 'Paged',
    caveat: 'High reliability, proactive trend flagging; async 2m turnaround.',
    canDelegate: true,
  },
  {
    id: 'team_triage_rn',
    shortRole: 'Triage RN',
    name: 'Chloe Vance, RN',
    availability: 'notes_only',
    availabilityLabel: 'Notes Only',
    caveat: 'Off shift since 09:00 — static handoff note only.',
    canDelegate: false,
  },
];

export const UNIFIED_CATALOG: CatalogItem[] = [
  // Stage 1 Core Bedside Tools (also in Stage 2+ catalog)
  {
    id: 'inspection_general',
    shortLabel: 'Inspect',
    label: 'Head, Neck & Oral Inspection',
    category: 'exams',
    minStage: 1,
    timeCostMinutes: 2,
    description: 'Check mastoid bone, press tragus, and inspect oropharynx with penlight.',
  },
  {
    id: 'vitals_temp',
    shortLabel: 'Temp',
    label: 'Thermometer (Temperature)',
    category: 'exams',
    minStage: 1,
    timeCostMinutes: 1,
    description: 'Measure oral temperature to evaluate fever severity.',
  },
  {
    id: 'vitals_bp',
    shortLabel: 'BP / Wt',
    label: 'BP Cuff, Pulse & Weight',
    category: 'exams',
    minStage: 1,
    timeCostMinutes: 2,
    description: 'Check pediatric blood pressure, radial pulse, RR, SpO₂, and scale weight.',
  },
  {
    id: 'otoscope',
    shortLabel: 'Otoscope',
    label: 'Otoscope (Right & Left Ears)',
    category: 'exams',
    minStage: 1,
    timeCostMinutes: 3,
    description: 'Compare healthy baseline left drum against symptomatic right drum.',
  },
  {
    id: 'stethoscope',
    shortLabel: 'Stetho',
    label: 'Stethoscope (Lungs & Heart)',
    category: 'exams',
    minStage: 1,
    timeCostMinutes: 2,
    description: 'Auscultate bilateral lung fields and precordium with baseline toggle.',
  },

  // Stage 2+ Point-of-Care & Labs
  {
    id: 'rapid_strep',
    shortLabel: 'Rapid Strep',
    label: 'Rapid Strep Antigen Swab',
    category: 'labs',
    minStage: 2,
    timeCostMinutes: 3,
    description: 'Point-of-care throat swab for Group A Streptococcus.',
    orderResult: {
      summary: 'Negative for Group A Strep',
      detail: 'Rapid streptococcal antigen screen negative. Matches non-exudative oropharynx.',
      status: 'normal',
    },
  },
  {
    id: 'urine_dipstick',
    shortLabel: 'UA Dip',
    label: 'Urinalysis Dipstick',
    category: 'labs',
    minStage: 2,
    timeCostMinutes: 3,
    description: 'Point-of-care urine dipstick for leukocyte esterase, nitrites, ketones.',
    orderResult: {
      summary: 'UA negative (no nitrites / leukocytes)',
      detail: 'Specific gravity 1.016 (well-hydrated), negative nitrites, negative leukocyte esterase.',
      status: 'normal',
    },
  },
  {
    id: 'cbc_bmp',
    shortLabel: 'CBC / BMP',
    label: 'CBC & Basic Metabolic Panel',
    category: 'labs',
    minStage: 2,
    timeCostMinutes: 5,
    description: 'Venipuncture lab panel evaluating WBC, hemoglobin, and electrolytes.',
    orderResult: {
      summary: 'WBC 12.4 k/µL (mildly elevated); BMP normal',
      detail: 'Mild reactive leukocytosis consistent with localized acute infection; electrolytes and renal function completely normal. (Unnecessary venipuncture in uncomplicated AOM.)',
      status: 'info',
    },
  },

  // Stage 2+ Imaging & Specialty
  {
    id: 'tympanometry',
    shortLabel: 'Tympano',
    label: 'Pneumatic Tympanometry',
    category: 'imaging',
    minStage: 2,
    timeCostMinutes: 3,
    description: 'Measures tympanic membrane compliance and middle-ear effusion pressure.',
    orderResult: {
      summary: 'Right Type B (flat) · Left Type A (normal)',
      detail: 'Right ear shows flat Type B tympanogram confirming impaired drum mobility from middle-ear effusion; left ear shows crisp normal Type A peak.',
      status: 'abnormal',
    },
  },
  {
    id: 'chest_xray',
    shortLabel: 'Chest X-Ray',
    label: 'Chest X-Ray (PA & Lateral)',
    category: 'imaging',
    minStage: 2,
    timeCostMinutes: 6,
    description: 'Radiograph to evaluate focal pulmonary consolidation.',
    orderResult: {
      summary: 'Clear lungs; no infiltrate or effusion',
      detail: 'Cardiomediastinal silhouette normal, lungs well-expanded and clear. Adds 6 simulated minutes and radiation without shifting the diagnosis.',
      status: 'normal',
    },
  },

  // Stage 2+ Medications & Formulary
  {
    id: 'rx_analgesia',
    shortLabel: 'Analgesia',
    label: 'Weight-Based Analgesia (Ibuprofen / Acetaminophen)',
    category: 'rx',
    minStage: 2,
    timeCostMinutes: 1,
    description: 'Immediate pain & fever control dosed for 24.0 kg.',
    rxId: 'rx_analgesia',
  },
  {
    id: 'rx_amoxicillin',
    shortLabel: 'Amoxicillin',
    label: 'Amoxicillin High-Dose Oral Suspension',
    category: 'rx',
    minStage: 2,
    timeCostMinutes: 1,
    description: '80–90 mg/kg/day divided BID × 5–7 days (first-line for AOM with NKDA).',
    rxId: 'rx_amoxicillin',
  },
  {
    id: 'rx_watchful_safety',
    shortLabel: 'Safety-Net',
    label: '48h Watchful Waiting Safety-Net Rx',
    category: 'rx',
    minStage: 2,
    timeCostMinutes: 1,
    description: 'Shared-decision observation with backup Rx and return precautions.',
    rxId: 'rx_watchful_safety',
  },
  {
    id: 'rx_ear_drops',
    shortLabel: 'Ear Drops',
    label: 'Ciprofloxacin / Dexamethasone Ear Drops',
    category: 'rx',
    minStage: 3,
    timeCostMinutes: 1,
    description: 'Topical fluoroquinolone/steroid drops for external canal infection.',
    rxId: 'rx_ear_drops',
  },
];

export interface PresetOrderSet {
  id: string;
  name: string;
  description: string;
  itemIds: string[];
  timeCostMinutes: number;
}

export const PRESET_ORDER_SETS: PresetOrderSet[] = [
  {
    id: 'os_pcp_intake',
    name: 'Pediatric Intake Vitals Bundle',
    description: 'Runs Thermometer + BP Cuff / Pulse / Weight together.',
    itemIds: ['vitals_temp', 'vitals_bp'],
    timeCostMinutes: 2,
  },
  {
    id: 'os_ear_workup',
    name: 'Focused Ear & Airway Exam',
    description: 'Head/Neck Inspection + Bilateral Otoscope + Stethoscope.',
    itemIds: ['inspection_general', 'otoscope', 'stethoscope'],
    timeCostMinutes: 5,
  },
  {
    id: 'os_aom_treatment',
    name: 'Uncomplicated AOM Discharge Set',
    description: 'Queues Weight-Based Analgesia + High-Dose Amoxicillin into SOAP Plan.',
    itemIds: ['rx_analgesia', 'rx_amoxicillin'],
    timeCostMinutes: 1,
  },
];
