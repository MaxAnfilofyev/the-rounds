import case001Data from './cases/pcp_001_otitis.json';
import case002Data from './cases/pcp_002_strep.json';
import case003Data from './cases/pcp_003_asthma.json';
import case004Data from './cases/pcp_004_cellulitis.json';
import case005Data from './cases/pcp_005_uti.json';
import case006Data from './cases/pcp_006_conjunctivitis.json';
import case007Data from './cases/pcp_007_pneumonia.json';
import type { CaseFile } from '../types/rounds';

export const CASE_REGISTRY: Record<string, CaseFile> = {
  pcp_001_otitis: case001Data as unknown as CaseFile,
  pcp_002_strep: case002Data as unknown as CaseFile,
  pcp_003_asthma: case003Data as unknown as CaseFile,
  pcp_004_cellulitis: case004Data as unknown as CaseFile,
  pcp_005_uti: case005Data as unknown as CaseFile,
  pcp_006_conjunctivitis: case006Data as unknown as CaseFile,
  pcp_007_pneumonia: case007Data as unknown as CaseFile,
};

export const PLAYABLE_CASE_IDS = [
  'pcp_001_otitis',
  'pcp_002_strep',
  'pcp_003_asthma',
  'pcp_004_cellulitis',
  'pcp_005_uti',
  'pcp_006_conjunctivitis',
  'pcp_007_pneumonia',
] as const;

export const CASE_SHORT_LABELS: Record<string, string> = {
  pcp_001_otitis: 'Case #1 · Ear Pain (Room 2)',
  pcp_002_strep: 'Case #2 · Sore Throat (Room 3)',
  pcp_003_asthma: 'Case #3 · Wheezing (Room 4)',
  pcp_004_cellulitis: 'Case #4 · Red Shin (Room 5)',
  pcp_005_uti: 'Case #5 · Burning & Urgency (Room 6)',
  pcp_006_conjunctivitis: 'Case #6 · Pink Eye (Room 7)',
  pcp_007_pneumonia: 'Case #7 · Cough & Fever (Room 8)',
};

export const CASE_PRACTICE_STEPS: Record<string, [string, string, string]> = {
  pcp_001_otitis: [
    'Ask the child and parent how the ear pain and fever began.',
    'Compare both ears with the otoscope and explain what looks different.',
    'Decide whether antibiotics or watchful waiting fits best and explain your plan.',
  ],
  pcp_002_strep: [
    'Ask Maya and her father how the sore throat and fever started.',
    'Inspect the tonsils and uvula, and palpate the anterior neck nodes for tenderness.',
    'Decide whether a rapid strep swab is needed and explain your treatment plan.',
  ],
  pcp_003_asthma: [
    'Ask Devon and his father about his asthma history, triggers, and home inhaler use.',
    'Check oxygen saturation and breathing rate, and listen to both lung fields for wheezing.',
    'Choose immediate bronchodilator + anti-inflammatory care and review his Asthma Action Plan.',
  ],
  pcp_004_cellulitis: [
    'Ask Rosa how the scrape happened, how quickly the redness spread, and screen for DVT risks.',
    'Inspect the right shin for warmth, borders, swelling, or pus, and check vital signs.',
    'Choose targeted oral antibiotic therapy, border marking, and clear return precautions.',
  ],
  pcp_005_uti: [
    'Ask Hannah about urinary symptoms and screen for fever, flank pain, or pregnancy.',
    'Check vitals, review the intake urinalysis, and confirm absence of CVA tenderness.',
    'Distinguish uncomplicated cystitis from pyelonephritis and select first-line therapy.',
  ],
  pcp_006_conjunctivitis: [
    'Ask Owen and his mother about morning crusting, classroom exposure, and any vision changes.',
    'Inspect both eyes for conjunctival redness, discharge, corneal clarity, and light sensitivity.',
    'Rule out corneal or orbital red flags and recommend topical treatment and hygiene steps.',
  ],
  pcp_007_pneumonia: [
    'Ask Arthur and his daughter about cough duration, sputum, fever, and exertional dyspnea.',
    'Check vitals (temperature, RR, SpO2) and listen to both lung bases for focal crackles.',
    'Assess outpatient safety (CURB-65), order a chest X-ray, and start empiric CAP therapy.',
  ],
};

export function getNextPlayableCaseId(currentCaseId: string): string | null {
  const idx = PLAYABLE_CASE_IDS.indexOf(currentCaseId as (typeof PLAYABLE_CASE_IDS)[number]);
  if (idx === -1 || idx + 1 >= PLAYABLE_CASE_IDS.length) return null;
  return PLAYABLE_CASE_IDS[idx + 1];
}
