import type { CaseFile } from '../types/rounds';
const files = import.meta.glob('./cases/*.json', { eager: true, import: 'default' }) as Record<
  string,
  CaseFile
>;
export const CASE_REGISTRY: Record<string, CaseFile> = {};
for (const path of Object.keys(files).sort()) {
  const file = files[path];
  if (path !== './cases/' + file.case_id + '.json') throw Error('Case ID must match ' + path);
  CASE_REGISTRY[file.case_id] = file;
}
export const PLAYABLE_CASE_IDS = Object.keys(CASE_REGISTRY);

export const CASE_SHORT_LABELS: Record<string, string> = {
  pcp_001_otitis: 'Case #1 · Ear Pain',
  pcp_002_strep: 'Case #2 · Sore Throat',
  pcp_003_asthma: 'Case #3 · Wheezing',
  pcp_004_cellulitis: 'Case #4 · Red Shin',
  pcp_005_uti: 'Case #5 · Burning & Urgency',
  pcp_006_conjunctivitis: 'Case #6 · Pink Eye',
  pcp_007_pneumonia: 'Case #7 · Cough & Fever',
};

export const CASE_PRACTICE_STEPS: Record<string, [string, string, string]> = {
  pcp_001_otitis: [
    'Ask Leah and her mother how the ear pain and fever began.',
    'Compare both ears with the otoscope and explain what looks different.',
    'Decide whether antibiotics or watchful waiting fits best and explain your plan.',
  ],
  pcp_002_strep: [
    'Ask Maya and her father how the sore throat and fever started.',
    'Inspect the tonsils and uvula, and palpate the anterior neck nodes for tenderness.',
    'Decide whether a rapid strep swab is needed and explain your treatment plan.',
  ],
  pcp_003_asthma: [
    'Ask Dana and her father about her asthma history, triggers, and home inhaler use.',
    'Check oxygen saturation and breathing rate, and listen to both lung fields for wheezing.',
    'Choose immediate bronchodilator + anti-inflammatory care and review her Asthma Action Plan.',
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
    'Ask Olivia and her mother about morning crusting, classroom exposure, and any vision changes.',
    'Inspect both eyes for conjunctival redness, discharge, corneal clarity, and light sensitivity.',
    'Rule out corneal or orbital red flags and recommend topical treatment and hygiene steps.',
  ],
  pcp_007_pneumonia: [
    'Ask Amara and her sister about cough duration, sputum, fever, and exertional dyspnea.',
    'Check vitals (temperature, RR, SpO2) and listen to both lung bases for focal crackles.',
    'Assess outpatient safety (CURB-65), order a chest X-ray, and start empiric CAP therapy.',
  ],
};

for (const file of Object.values(CASE_REGISTRY)) {
  if (!file.delivery) continue;
  CASE_SHORT_LABELS[file.case_id] = file.delivery.shortLabel;
  CASE_PRACTICE_STEPS[file.case_id] = file.delivery.steps;
}
export function getNextPlayableCaseId(currentCaseId: string): string | null {
  const idx = PLAYABLE_CASE_IDS.indexOf(currentCaseId as (typeof PLAYABLE_CASE_IDS)[number]);
  if (idx === -1 || idx + 1 >= PLAYABLE_CASE_IDS.length) return null;
  return PLAYABLE_CASE_IDS[idx + 1];
}
