export type CatalogCategory = 'exams' | 'labs' | 'imaging' | 'rx';

export interface CatalogItem {
  id: string;
  shortLabel: string;
  label: string;
  category: CatalogCategory;
  minStage: 1 | 2 | 3;
  timeCostMinutes: number;
  description: string;
  orderResult?: {
    summary: string;
    detail: string;
    status: 'normal' | 'abnormal' | 'info';
  };
  rxId?: string;
}

export const UNIFIED_CATALOG: CatalogItem[] = [
  // Stage 1 Starter Tools (Plain-language names per UI_SPEC §3)
  {
    id: 'stethoscope',
    shortLabel: 'Stethoscope',
    label: 'Listen with Stethoscope (Lungs & Heart)',
    category: 'exams',
    minStage: 1,
    timeCostMinutes: 2,
    description: 'Listen to Leo’s breathing and heartbeat alongside a normal baseline.',
  },
  {
    id: 'vitals_bp',
    shortLabel: 'BP Cuff',
    label: 'BP Cuff, Pulse & Scale Weight',
    category: 'exams',
    minStage: 1,
    timeCostMinutes: 2,
    description: 'Check blood pressure, pulse, breathing rate, oxygen, and weight.',
  },
  {
    id: 'otoscope',
    shortLabel: 'Ear Scope',
    label: 'Ear Scope (Right & Left Ear Exam)',
    category: 'exams',
    minStage: 1,
    timeCostMinutes: 3,
    description: 'Look closely inside both ears to compare the eardrums side by side.',
  },
  {
    id: 'vitals_temp',
    shortLabel: 'Thermometer',
    label: 'Oral Thermometer (Body Temperature)',
    category: 'exams',
    minStage: 1,
    timeCostMinutes: 1,
    description: 'Check oral temperature to confirm fever severity.',
  },
  {
    id: 'inspection_general',
    shortLabel: 'Physical Exam',
    label: 'Head, Throat & Behind-Ear Check',
    category: 'exams',
    minStage: 1,
    timeCostMinutes: 2,
    description: 'Check behind both ears, press outer ear flap, and look in the throat.',
  },

  // Point-of-Care & Lab Tests (available from Stage 1 via Catalog / More Tools)
  {
    id: 'rapid_strep',
    shortLabel: 'Strep Swab',
    label: 'Rapid Strep Throat Swab',
    category: 'labs',
    minStage: 1,
    timeCostMinutes: 3,
    description: 'Quick throat swab to check for Group A Strep bacteria.',
    orderResult: {
      summary: 'Negative for Strep',
      detail: 'Rapid strep antigen test is negative.',
      status: 'normal',
    },
  },
  {
    id: 'urine_dipstick',
    shortLabel: 'Urine Test',
    label: 'Quick Urine Dipstick (Urinalysis)',
    category: 'labs',
    minStage: 1,
    timeCostMinutes: 3,
    description: 'Checks leukocyte esterase, nitrites, blood, and hydration to evaluate urinary tract infection.',
    orderResult: {
      summary: 'Normal urine test (well hydrated)',
      detail: 'Normal hydration markers; negative leukocyte esterase and nitrites.',
      status: 'normal',
    },
  },
  {
    id: 'cbc_bmp',
    shortLabel: 'Blood Panel',
    label: 'Routine Blood Count & Chemistry (CBC / BMP)',
    category: 'labs',
    minStage: 1,
    timeCostMinutes: 5,
    description: 'Blood draw checking white blood cells and electrolytes.',
    orderResult: {
      summary: 'Mildly elevated white blood cells (12.4); chemistry normal',
      detail: 'Mild reactive white-cell bump consistent with local infection; chemistry panel within normal limits.',
      status: 'info',
    },
  },

  // Imaging & Ear Pressure Test
  {
    id: 'tympanometry',
    shortLabel: 'Ear Pressure',
    label: 'Ear Pressure Test (Tympanometry)',
    category: 'imaging',
    minStage: 1,
    timeCostMinutes: 3,
    description: 'Measures eardrum movement to check for trapped fluid behind the drum.',
    orderResult: {
      summary: 'Normal bilateral eardrum mobility (Type A)',
      detail: 'Normal Type A tympanograms bilaterally; no middle-ear effusion.',
      status: 'normal',
    },
  },
  {
    id: 'chest_xray',
    shortLabel: 'Chest X-Ray',
    label: 'Chest X-Ray (PA & Lateral)',
    category: 'imaging',
    minStage: 1,
    timeCostMinutes: 5,
    description: 'Radiograph of the lungs to evaluate for consolidation, hyperinflation, or effusion.',
    orderResult: {
      summary: 'Clear lung fields, no focal consolidation',
      detail: 'No acute cardiopulmonary infiltrate, effusion, or pneumothorax.',
      status: 'normal',
    },
  },
  {
    id: 'spirometry',
    shortLabel: 'Spirometry',
    label: 'Spirometry / Peak Expiratory Flow (PEF)',
    category: 'labs',
    minStage: 1,
    timeCostMinutes: 4,
    description: 'Measures airflow (FEV1, FVC, PEF) to assess obstructive airway disease and bronchodilator response.',
    orderResult: {
      summary: 'Normal spirometry (FEV1/FVC > 80%, normal PEF)',
      detail: 'No airflow obstruction or significant bronchodilator reversibility.',
      status: 'normal',
    },
  },

  // Stage 2+ Medications & Treatments
  {
    id: 'rx_analgesia',
    shortLabel: 'Pain Relief',
    label: 'Weight-Based Pain & Fever Relief (Ibuprofen / Acetaminophen)',
    category: 'rx',
    minStage: 2,
    timeCostMinutes: 1,
    description: 'Immediate ear pain & fever comfort dosed for 24.0 kg.',
    rxId: 'rx_analgesia',
  },
  {
    id: 'rx_amoxicillin',
    shortLabel: 'Amoxicillin',
    label: 'Amoxicillin Liquid (First-Line Ear Antibiotic)',
    category: 'rx',
    minStage: 2,
    timeCostMinutes: 1,
    description: '80–90 mg/kg/day twice daily for 5–7 days (safe with no drug allergies).',
    rxId: 'rx_amoxicillin',
  },
  {
    id: 'rx_watchful_safety',
    shortLabel: 'Watch & Wait',
    label: '48-Hour Watch & Wait + Safety-Net Prescription',
    category: 'rx',
    minStage: 2,
    timeCostMinutes: 1,
    description: 'Shared decision to monitor for 48 hours with clear return precautions.',
    rxId: 'rx_watchful_safety',
  },
  {
    id: 'rx_ear_drops',
    shortLabel: 'Ear Drops',
    label: 'Antibiotic Ear Drops (Outer Canal)',
    category: 'rx',
    minStage: 3,
    timeCostMinutes: 1,
    description: 'Treats outer ear canal infections (swimmer’s ear)—cannot cross an intact eardrum.',
    rxId: 'rx_ear_drops',
  },
];

export interface RoutineTestBundle {
  id: string;
  name: string;
  description: string;
  itemIds: string[];
  timeCostMinutes: number;
}

export const ROUTINE_TEST_BUNDLES: RoutineTestBundle[] = [
  {
    id: 'bundle_basic_checks',
    name: 'Basic Intake Vital Signs Bundle',
    description: 'Measures Oral Temperature + Blood Pressure, Pulse & Weight together.',
    itemIds: ['vitals_temp', 'vitals_bp'],
    timeCostMinutes: 2,
  },
  {
    id: 'bundle_ear_airway',
    name: 'Complete Ear & Breathing Check',
    description: 'Runs Head & Neck Check + Ear Scope + Listen with Stethoscope.',
    itemIds: ['inspection_general', 'otoscope', 'stethoscope'],
    timeCostMinutes: 5,
  },
  {
    id: 'bundle_ear_comfort',
    name: 'Ear Infection Comfort & First-Line Plan',
    description: 'Adds Weight-Based Pain Relief + Amoxicillin to Living Case Notes.',
    itemIds: ['rx_analgesia', 'rx_amoxicillin'],
    timeCostMinutes: 1,
  },
];

export function getCaseOrderResult(
  caseId: string,
  item: CatalogItem,
): CatalogItem['orderResult'] {
  const overrides: Record<string, Record<string, NonNullable<CatalogItem['orderResult']>>> = {
    pcp_001_otitis: {
      tympanometry: {
        summary: 'Right drum stiff (Type B fluid) · Left drum normal (Type A)',
        detail: 'Flat Type B right-ear reading confirms trapped middle-ear effusion; healthy Type A left-ear baseline.',
        status: 'abnormal',
      },
    },
    pcp_002_strep: {
      rapid_strep: {
        summary: 'Positive for Group A Streptococcus (GAS)',
        detail: 'Rapid antigen detection test is strongly positive for Group A Strep.',
        status: 'abnormal',
      },
    },
    pcp_003_asthma: {
      spirometry: {
        summary: 'Reduced PEF (68% predicted) & FEV1/FVC 0.68 · +18% improvement after albuterol',
        detail: 'Obstructive airflow pattern with significant bronchodilator reversibility, confirming acute asthma exacerbation.',
        status: 'abnormal',
      },
      chest_xray: {
        summary: 'Mild bilateral hyperinflation; no focal consolidation',
        detail: 'Lungs show mild air trapping consistent with reactive airway exacerbation; no lobar pneumonia or pneumothorax.',
        status: 'info',
      },
    },
    pcp_004_cellulitis: {
      cbc_bmp: {
        summary: 'Mild leukocytosis (WBC 12.1); normal chemistry',
        detail: 'Mildly elevated white blood cell count consistent with localized bacterial skin infection; renal function normal.',
        status: 'info',
      },
    },
    pcp_005_uti: {
      urine_dipstick: {
        summary: 'Positive Leukocyte Esterase (2+), Positive Nitrites, Trace Blood · Urine hCG Negative',
        detail: 'Point-of-care urinalysis shows 2+ leukocyte esterase, positive nitrites, and trace blood, confirming bacterial urinary tract infection. Urine pregnancy test is negative.',
        status: 'abnormal',
      },
    },
    pcp_007_pneumonia: {
      chest_xray: {
        summary: 'Right lower lobe focal airspace consolidation',
        detail: 'PA and lateral chest radiograph demonstrates a focal right lower lobe infiltrate consistent with community-acquired lobar pneumonia; no pleural effusion.',
        status: 'abnormal',
      },
    },
  };
  return overrides[caseId]?.[item.id] ?? item.orderResult;
}
