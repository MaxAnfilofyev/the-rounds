import type { GlossaryTerm } from '../types/rounds';

export interface GlossaryEntryWithAliases extends GlossaryTerm {
  aliases?: string[];
}

/**
 * Comprehensive built-in clinical, anatomical, pharmacological, and scientific
 * dictionary so Marina can tap any medical term anywhere in The Rounds for an
 * instant plain-English explanation + Greek/Latin root breakdown.
 */
export const CORE_MEDICAL_GLOSSARY: GlossaryEntryWithAliases[] = [
  {
    term: 'acute otitis media',
    aliases: ['otitis media', 'aom'],
    plain_english:
      'A sudden middle-ear infection with trapped fluid and an inflamed, bulging eardrum—often following a viral cold.',
    roots: 'acutus (Latin: sharp/sudden) + ot- (ear) + -itis (inflammation) + media (middle)',
  },
  {
    term: 'otitis externa',
    plain_english:
      'Infection of the outer ear canal ("swimmer’s ear"), causing sharp pain when pressing the tragus or pulling the outer ear.',
    roots: 'ot- (Greek: ear) + -itis (inflammation) + externa (Latin: outer)',
  },
  {
    term: 'otitis',
    plain_english: 'Inflammation or infection of the ear.',
    roots: 'ot- (Greek: ear) + -itis (Greek: inflammation)',
  },
  {
    term: 'otalgia',
    plain_english: 'Ear pain or earache, often worse when lying flat as fluid pressure rises.',
    roots: 'ot- (Greek: ear) + -algia (Greek: pain)',
  },
  {
    term: 'tympanic membrane',
    aliases: ['tympanic'],
    plain_english:
      'The thin, water-tight eardrum separating the outer ear canal from the air-filled middle ear space.',
    roots: 'tympanon (Greek: kettledrum) + membrana (Latin: thin skin)',
  },
  {
    term: 'erythema',
    aliases: ['erythematous'],
    plain_english: 'Redness of tissue caused by increased blood flow during inflammation.',
    roots: 'erythros (Greek: red) + -ema (condition)',
  },
  {
    term: 'effusion',
    plain_english:
      'An abnormal collection of fluid trapped inside a body cavity, such as behind the eardrum.',
    roots: 'ex- (Latin: out) + fundere (Latin: to pour)',
  },
  {
    term: 'pyrexia',
    aliases: ['febrile'],
    plain_english: 'Fever—an elevated core body temperature set higher by immune signaling.',
    roots: 'pyr- (Greek: fire/heat) + -exia (condition) · febris (Latin: fever)',
  },
  {
    term: 'antipyretic',
    aliases: ['antipyretics'],
    plain_english:
      'A fever-reducing medicine (like ibuprofen or acetaminophen) that lowers the brain’s temperature set-point temporarily.',
    roots: 'anti- (Greek: against) + pyr- (Greek: fire/fever)',
  },
  {
    term: 'analgesia',
    aliases: ['analgesic'],
    plain_english: 'Pain relief—using medication or care to calm pain signals without causing unconsciousness.',
    roots: 'an- (Greek: without) + -algia (Greek: pain)',
  },
  {
    term: 'eustachian',
    plain_english:
      'The narrow drainage tube linking the middle ear to the back of the throat; equalizes pressure and clogs easily after colds.',
    roots: 'Named for 16th-century anatomist Bartolomeo Eustachi',
  },
  {
    term: 'otorrhea',
    plain_english: 'Fluid, mucus, or pus draining out of the ear canal.',
    roots: 'ot- (Greek: ear) + -rrhea (Greek: flow/discharge)',
  },
  {
    term: 'mastoiditis',
    plain_english:
      'A serious spread of middle-ear infection into the honeycombed mastoid bone behind the ear, causing redness, swelling, and tenderness.',
    roots: 'mastos (Greek: breast-shaped) + -oeides (resembling) + -itis (inflammation)',
  },
  {
    term: 'mastoid',
    aliases: ['retroauricular', 'post-auricular'],
    plain_english:
      'The honeycombed bone directly behind the ear; checking it rules out dangerous bone spread of an ear infection.',
    roots: 'mastos (Greek: breast-shaped) + -oeides (resembling) · retro- (behind) + auris (ear)',
  },
  {
    term: 'tragus',
    aliases: ['tragal'],
    plain_english:
      'The small cartilage flap right in front of the ear canal opening; sharp pain when pressed points toward an outer canal infection.',
    roots: 'tragos (Greek: goat—referring to tiny hairs near the canal)',
  },
  {
    term: 'pinna',
    plain_english: 'The visible outer shell of the ear that funnels sound waves into the canal.',
    roots: 'pinna (Latin: wing or feather)',
  },
  {
    term: 'otoscope',
    aliases: ['otoscopy', 'otoscopic'],
    plain_english: 'A lighted magnifying scope used to look down the ear canal at the eardrum.',
    roots: 'ot- (Greek: ear) + -skopein (Greek: to look/examine)',
  },
  {
    term: 'speculum',
    plain_english: 'A smooth funnel-shaped tip placed on an otoscope to gently guide light into the ear canal.',
    roots: 'speculum (Latin: mirror, from specere: to look)',
  },
  {
    term: 'tympanometry',
    plain_english:
      'A quick painless air-puff test that measures how flexibly the eardrum moves (stiff when fluid sits behind it).',
    roots: 'tympanon (Greek: drum) + -metria (Greek: measurement)',
  },
  {
    term: 'stethoscope',
    plain_english: 'An acoustic listening instrument used to hear breath sounds, heartbeats, and blood flow.',
    roots: 'stethos (Greek: chest) + -skopein (Greek: to examine)',
  },
  {
    term: 'auscultation',
    aliases: ['auscultate', 'auscultating'],
    plain_english: 'Listening carefully to internal body sounds (lungs, heart, bowel) with a stethoscope.',
    roots: 'auscultare (Latin: to listen attentively)',
  },
  {
    term: 'vesicular',
    plain_english: 'Soft, low-pitched, rustling breath sounds heard over healthy air-filled lung tissue.',
    roots: 'vesicula (Latin: tiny air sac / blister)',
  },
  {
    term: 'wheezes',
    aliases: ['wheeze', 'wheezing'],
    plain_english: 'High-pitched musical whistling sounds made when air squeezes through narrowed airways.',
    roots: 'Old Norse hvæsa (to hiss)',
  },
  {
    term: 'crackles',
    aliases: ['crackle', 'rales'],
    plain_english: 'Brief, discontinuous popping sounds heard in lungs when fluid-filled tiny air sacs snap open.',
    roots: 'Onomatopoeia · râle (French: rattle)',
  },
  {
    term: 'rhonchi',
    plain_english: 'Low-pitched, snore-like rumbling lung sounds caused by mucus in larger airways.',
    roots: 'rhonchos (Greek: snoring)',
  },
  {
    term: 'precordium',
    aliases: ['mitral'],
    plain_english: 'The area of the front chest wall directly over the heart where cardiac sounds are heard best.',
    roots: 'prae- (Latin: before/in front of) + cor (Latin: heart)',
  },
  {
    term: 'murmur',
    aliases: ['murmurs'],
    plain_english: 'A whooshing or blowing sound heard between heartbeats caused by turbulent blood flow.',
    roots: 'murmurare (Latin: to hum or rumble)',
  },
  {
    term: 'perfusion',
    aliases: ['well-perfused'],
    plain_english: 'Steady delivery of oxygen-rich blood through tiny vessels to nourish body tissues.',
    roots: 'per- (Latin: through) + fundere (Latin: to pour)',
  },
  {
    term: 'hemodynamic',
    aliases: ['hemodynamics', 'hemodynamically'],
    plain_english: 'How steadily blood is circulating and maintaining pressure through the heart and vessels.',
    roots: 'haima (Greek: blood) + dynamis (Greek: power/force)',
  },
  {
    term: 'tachycardia',
    plain_english: 'A faster-than-normal heart rate—commonly rises with fever, pain, anxiety, or dehydration.',
    roots: 'tachys (Greek: swift) + kardia (Greek: heart)',
  },
  {
    term: 'hypotension',
    plain_english: 'Abnormally low blood pressure, which can reduce blood flow to the brain and organs.',
    roots: 'hypo- (Greek: under/low) + tensio (Latin: stretching/pressure)',
  },
  {
    term: 'orthostatic',
    plain_english: 'Related to standing upright—e.g., checking if blood pressure drops when a patient stands up.',
    roots: 'orthos (Greek: straight/upright) + statikos (standing)',
  },
  {
    term: 'sepsis',
    aliases: ['septic'],
    plain_english: 'A dangerous, body-wide inflammatory reaction to infection that can threaten blood pressure and organs.',
    roots: 'sepsis (Greek: decay/putrefaction)',
  },
  {
    term: 'bilateral',
    aliases: ['bilaterally'],
    plain_english: 'On both the left and right sides of the body (useful for comparing a sore side against a healthy baseline).',
    roots: 'bi- (Latin: two) + latus (Latin: side)',
  },
  {
    term: 'unilateral',
    plain_english: 'Affecting only one side of the body (left or right).',
    roots: 'uni- (Latin: one) + latus (Latin: side)',
  },
  {
    term: 'laterality',
    plain_english: 'Which side of the body (left, right, or both) a symptom or exam finding affects.',
    roots: 'latus (Latin: side)',
  },
  {
    term: 'supine',
    plain_english: 'Lying flat on one’s back facing upward.',
    roots: 'supinus (Latin: lying back)',
  },
  {
    term: 'oropharynx',
    plain_english: 'The visible back wall of the throat and tonsil area seen when shining a penlight into an open mouth.',
    roots: 'os/oris (Latin: mouth) + pharynx (Greek: throat)',
  },
  {
    term: 'pharyngitis',
    plain_english: 'Inflammation or infection of the throat (sore throat), caused by viruses or strep bacteria.',
    roots: 'pharynx (Greek: throat) + -itis (Greek: inflammation)',
  },
  {
    term: 'exudate',
    aliases: ['exudates'],
    plain_english: 'White or yellow protein-rich fluid/patches oozing onto inflamed tissue such as tonsils.',
    roots: 'ex- (Latin: out) + sudare (Latin: to sweat/ooze)',
  },
  {
    term: 'tonsillar',
    plain_english: 'Relating to the tonsils—paired immune tissue pads at the back of the throat.',
    roots: 'tonsillae (Latin: almond-shaped glands of the throat)',
  },
  {
    term: 'streptococcal',
    aliases: ['strep'],
    plain_english: 'Caused by Streptococcus bacteria (the classic cause of bacterial strep throat).',
    roots: 'streptos (Greek: twisted chain) + kokkos (Greek: berry/sphere)',
  },
  {
    term: 'pneumonia',
    plain_english: 'Infection deep inside the lung’s tiny air sacs, filling them with fluid or inflammatory cells.',
    roots: 'pneumon (Greek: lung) + -ia (condition)',
  },
  {
    term: 'retractions',
    plain_english: 'Visible inward pulling of skin between ribs or at the neck when someone works hard to breathe.',
    roots: 're- (Latin: back) + trahere (Latin: to pull)',
  },
  {
    term: 'amoxicillin',
    plain_english:
      'A widely used, child-safe oral penicillin-family antibiotic that disrupts bacterial cell walls.',
    roots: 'Amino-hydroxy-penicillin (beta-lactam antibiotic class)',
  },
  {
    term: 'beta-lactam',
    plain_english:
      'A chemical ring structure found in penicillins like amoxicillin that jams bacterial cell-wall assembly enzymes.',
    roots: 'Beta (2nd carbon position) + lactam (cyclic amide ring)',
  },
  {
    term: 'peptidoglycan',
    plain_english:
      'The tough mesh armor wrapped around bacterial cells—absent in human cells and viruses, making it an ideal antibiotic target.',
    roots: 'peptos (Greek: digested/peptide chain) + glykys (Greek: sweet/sugar)',
  },
  {
    term: 'capsid',
    plain_english: 'The protective protein shell enclosing a virus’s genetic material (no bacterial cell wall).',
    roots: 'capsa (Latin: box or case)',
  },
  {
    term: 'ciprofloxacin',
    plain_english: 'A fluoroquinolone antibiotic often combined into topical ear drops for outer canal infections or ear tubes.',
    roots: 'Cyclopropyl-fluoroquinolone antibiotic',
  },
  {
    term: 'dexamethasone',
    plain_english: 'A potent anti-inflammatory steroid medication that reduces tissue swelling.',
    roots: 'Synthetic glucocorticoid corticosteroid',
  },
  {
    term: 'topical',
    plain_english: 'Applied directly onto a body surface (like skin or ear canal) rather than swallowed into the bloodstream.',
    roots: 'topos (Greek: place/local surface)',
  },
  {
    term: 'ibuprofen',
    aliases: ['nsaid'],
    plain_english: 'A non-steroidal anti-inflammatory medicine (NSAID) that eases pain, swelling, and fever for ~4–6 hours.',
    roots: 'Isobutyl-propanoic-phenolic acid',
  },
  {
    term: 'acetaminophen',
    plain_english: 'A gentle fever and pain reliever (Tylenol / paracetamol) dosed by weight in children.',
    roots: 'N-acetyl-para-aminophenol',
  },
  {
    term: 'prostaglandins',
    aliases: ['prostaglandin'],
    plain_english:
      'Local chemical messenger molecules that trigger pain sensitivity, swelling, and the brain’s fever signal.',
    roots: 'First isolated in 1935; lipid signaling hormones',
  },
  {
    term: 'cyclooxygenase',
    aliases: ['cox'],
    plain_english: 'The enzyme that builds prostaglandins; ibuprofen temporarily blocks COX to calm fever and pain.',
    roots: 'kyklos (Greek: ring) + oxygen + -ase (enzyme)',
  },
  {
    term: 'hypothalamus',
    plain_english: 'A small deep-brain control center that regulates body temperature like a built-in thermostat.',
    roots: 'hypo- (Greek: under) + thalamos (Greek: inner chamber)',
  },
  {
    term: 'hydrostatic',
    plain_english: 'Pressure created by the weight and height of a resting fluid column (rises in head vessels when lying flat).',
    roots: 'hydor (Greek: water/fluid) + statikos (standing still)',
  },
  {
    term: 'acoustic impedance',
    plain_english: 'Resistance a medium offers to passing sound waves; liquid behind an eardrum stiffens it and reflects sound.',
    roots: 'akoustikos (Greek: hearing) + impedire (Latin: to hinder)',
  },
  {
    term: 'ossicles',
    plain_english: 'The three tiniest bones in the human body (malleus, incus, stapes) relaying vibrations across the middle ear.',
    roots: 'ossiculum (Latin: little bone)',
  },
  {
    term: 'osmotic',
    plain_english: 'Driven by water moving across a membrane toward higher solute concentration—which bursts wall-less bacteria.',
    roots: 'osmos (Greek: push or thrust)',
  },
  {
    term: 'mucosa',
    aliases: ['mucosal'],
    plain_english: 'The moist, blood-vessel-rich inner lining of passages like the nose, throat, and middle ear.',
    roots: 'mucus (Latin: protective lining fluid)',
  },
  {
    term: 'nkda',
    plain_english: 'No Known Drug Allergies—a vital safety check before prescribing any medication.',
    roots: 'Abbreviation: No Known Drug Allergies',
  },
  {
    term: 'uri',
    plain_english: 'Upper Respiratory Infection—the clinical shorthand for a common viral cold of the nose and throat.',
    roots: 'Abbreviation: Upper Respiratory Infection',
  },
  {
    term: 'spo2',
    plain_english: 'Peripheral oxygen saturation—percentage of red blood cells carrying oxygen (healthy is usually 95–100%).',
    roots: 'S (saturation) + p (peripheral) + O₂ (oxygen)',
  },
  {
    term: 'cbc',
    plain_english: 'Complete Blood Count—a blood test measuring white blood cells (infection), red cells, and platelets.',
    roots: 'Abbreviation: Complete Blood Count',
  },
  {
    term: 'bmp',
    plain_english: 'Basic Metabolic Panel—a blood test checking hydration electrolytes (sodium, potassium), kidney function, and glucose.',
    roots: 'Abbreviation: Basic Metabolic Panel',
  },
  {
    term: 'bid',
    plain_english: 'Twice daily dosing (typically every 12 hours).',
    roots: 'bis in die (Latin: twice a day)',
  },
  {
    term: 'ent',
    plain_english: 'Ear, Nose, and Throat specialist (otolaryngologist) who handles complex or surgical ear/airway conditions.',
    roots: 'Abbreviation: Ear, Nose, and Throat',
  },
  {
    term: 'triage',
    plain_english: 'Initial clinic or ER check-in sorting how urgently a patient needs to be seen and gathering first clues.',
    roots: 'trier (French: to sort or sift)',
  },
  {
    term: 'differential',
    aliases: ['differentials'],
    plain_english: 'A ranked shortlist of competing medical explanations you actively test and rule in or out.',
    roots: 'differre (Latin: to distinguish/carry apart)',
  },
  {
    term: 'palpate',
    plain_english: 'To examine part of the body gently with the hands and fingers to check for tenderness or swelling.',
    roots: 'palpare (Latin: to touch softly/feel)',
  },
  {
    term: 'capillary refill',
    plain_english: 'How fast pink color returns after pressing a fingernail or toe (< 2 seconds shows brisk blood flow).',
    roots: 'capillus (Latin: hair-thin blood vessel)',
  },
  {
    term: 'cranial nerves',
    plain_english: 'The 12 paired nerves emerging directly from the brain to control vision, hearing, facial movement, and swallowing.',
    roots: 'kranion (Greek: skull) + nervus (Latin: nerve)',
  },
  {
    term: 'patellar',
    plain_english: 'Relating to the kneecap—commonly tapped gently to test spinal nerve reflexes.',
    roots: 'patella (Latin: small pan/dish)',
  },
  {
    term: 'decompensation',
    plain_english: 'When the body can no longer keep up with an illness and vital signs begin drifting downward.',
    roots: 'de- (Latin: reversal) + compensare (to balance)',
  },
  {
    term: 'perforated',
    aliases: ['perforation'],
    plain_english: 'Having a small tear or hole—e.g., when fluid pressure ruptures an eardrum so pus drains out.',
    roots: 'per- (Latin: through) + forare (Latin: to pierce)',
  },
  {
    term: 'refractory',
    plain_english: 'Stubborn—failing to improve after standard first-line treatment.',
    roots: 'refractarius (Latin: stubborn/resistant)',
  },
  {
    term: 'bronchospasm',
    plain_english: 'Tightening of the smooth muscles wrapped around lung airways, narrowing airflow and causing wheezing.',
    roots: 'bronchos (Greek: windpipe) + spasmos (Greek: sudden tightening)',
  },
];

/**
 * Merges case-specific glossary terms with the global CORE_MEDICAL_GLOSSARY
 * and expands aliases into a lookup table + compiled matcher for GlossaryText.
 */
export function buildUnifiedGlossary(caseTerms: GlossaryTerm[] = []): {
  canonicalTerms: GlossaryTerm[];
  lookupMap: Map<string, GlossaryTerm>;
  matcherRegex: RegExp | null;
} {
  const canonicalByKey = new Map<string, GlossaryEntryWithAliases>();

  for (const core of CORE_MEDICAL_GLOSSARY) {
    canonicalByKey.set(core.term.toLowerCase(), core);
  }
  // Case-specific terms override/extend core definitions while preserving core aliases
  for (const ct of caseTerms) {
    const key = ct.term.toLowerCase();
    const existing = canonicalByKey.get(key);
    canonicalByKey.set(key, {
      ...ct,
      aliases: existing?.aliases,
    });
  }

  const lookupMap = new Map<string, GlossaryTerm>();
  const allMatchStrings: string[] = [];

  for (const entry of canonicalByKey.values()) {
    const canonical: GlossaryTerm = {
      term: entry.term,
      plain_english: entry.plain_english,
      roots: entry.roots,
    };
    const key = entry.term.toLowerCase();
    lookupMap.set(key, canonical);
    allMatchStrings.push(entry.term);

    if (entry.aliases) {
      for (const alias of entry.aliases) {
        const aliasKey = alias.toLowerCase();
        if (!lookupMap.has(aliasKey)) {
          lookupMap.set(aliasKey, canonical);
          allMatchStrings.push(alias);
        }
      }
    }
  }

  if (allMatchStrings.length === 0) {
    return { canonicalTerms: [], lookupMap, matcherRegex: null };
  }

  const escaped = Array.from(new Set(allMatchStrings))
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .sort((a, b) => b.length - a.length);

  return {
    canonicalTerms: Array.from(canonicalByKey.values()).map(({ term, plain_english, roots }) => ({
      term,
      plain_english,
      roots,
    })),
    lookupMap,
    matcherRegex: new RegExp(`\\b(${escaped.join('|')})\\b`, 'gi'),
  };
}
