import type { PlayerState } from '../types/rounds';

// Short first-use glosses. The existing glossary still provides full explanations.
export const meanings: Record<string, string> = {
  'otoscope': 'a light for looking inside an ear',
  'tympanic membrane': 'eardrum',
  'febrile': 'has a fever',
  'pharyngitis': 'a swollen, sore throat',
  'exudate': 'fluid or patches on inflamed tissue',
  'amoxicillin': 'an antibiotic for some bacterial infections',
  'palpate': 'gently feel with your fingers',
  'auscultation': 'listening to sounds inside the body',
  'wheezes': 'musical, whistling breaths',
  'bronchospasm': 'muscles tightening around airways',
  'erythema': 'skin redness',
  'crackles': 'short popping sounds',
  'tachycardia': 'a fast heartbeat',
  'flank': 'side between the ribs and hip',
  'conjunctiva': 'thin lining over the white of the eye',
  'cartilage': 'smooth tissue cushioning a joint',
  'median nerve': 'a nerve that passes through the wrist into the hand',
};

export const caseWords: Record<string,string[]> = {
  pcp_001_otitis: ['otoscope','tympanic membrane','febrile'],
  pcp_002_strep: ['palpate','pharyngitis','exudate','amoxicillin'],
  pcp_003_asthma: ['auscultation','wheezes','bronchospasm'],
  pcp_004_cellulitis: ['erythema','palpate'],
  pcp_005_uti: ['flank','palpate'],
  pcp_006_conjunctivitis: ['conjunctiva'],
  pcp_007_pneumonia: ['crackles','auscultation','tachycardia'],
  pcp_008_knee: ['cartilage'],
  pcp_009_wrist: ['median nerve'],
};

export function familiarWords(player: PlayerState) {
  const familiar = new Set([...(player.familiarWords ?? []),
    ...Object.keys(player.term_mastery).filter(key => player.term_mastery[key].used_count >= 2)]);
  for (const word of player.reviewWords ?? []) familiar.delete(word);
  return familiar;
}

export function independentSkills(player: PlayerState) {
  const counts = new Map<string, number>();
  for (const visit of player.completed_cases) {
    for (const step of visit.practice ?? []) {
      if (step.done && !step.assisted) counts.set(step.id, (counts.get(step.id) ?? 0) + 1);
    }
  }
  return new Set([...counts].filter(([, n]) => n >= 2).map(([key]) => key));
}
