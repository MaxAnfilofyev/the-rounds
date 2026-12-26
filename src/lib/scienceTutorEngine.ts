import type { ConceptDepth, ConceptDomain } from '../types/rounds';

export interface ScienceTutorMessage {
  id: string;
  sender: 'tutor' | 'player';
  text: string;
  domain?: ConceptDomain;
  depthBadge?: 'Intuition' | 'Mechanism' | 'First Principles';
  followUpQuestion?: string;
}

export interface ScienceCuriosityPrompt {
  id: string;
  domain: ConceptDomain;
  label: string;
  question: string;
  conceptIds: string[];
}

export const CASE_1_SCIENCE_PROMPTS: ScienceCuriosityPrompt[] = [
  {
    id: 'sci_pressure_pillow',
    domain: 'physics',
    label: 'Why does lying flat make the ear thump?',
    question: 'Why does Leo’s right ear thump so much harder when he lies flat on his pillow?',
    conceptIds: ['hydrostatic_ear_pressure', 'eustachian_drainage'],
  },
  {
    id: 'sci_muffled_sound',
    domain: 'physics',
    label: 'Why did his hearing sound muffled?',
    question: 'Why did Leo say everything sounded muffled like he was under a blanket?',
    conceptIds: ['acoustic_impedance', 'tympanic_landmarks'],
  },
  {
    id: 'sci_bacteria_vs_virus',
    domain: 'biology',
    label: 'Why don’t antibiotics cure a viral cold?',
    question: 'Why does amoxicillin clear a bacterial middle-ear infection but do nothing to a viral cold?',
    conceptIds: ['bacterial_vs_viral_cell', 'beta_lactam_pharmacology'],
  },
  {
    id: 'sci_drops_vs_oral',
    domain: 'chemistry',
    label: 'How does oral medicine reach the ear?',
    question: 'Why can’t ear drops reach the middle ear, and how does swallowed amoxicillin get there instead?',
    conceptIds: ['beta_lactam_pharmacology', 'tympanic_landmarks'],
  },
  {
    id: 'sci_ibuprofen_fever',
    domain: 'chemistry',
    label: 'How did 5 a.m. ibuprofen mask the fever?',
    question: 'How does ibuprofen lower Leo’s fever for a few hours without actually curing the infection?',
    conceptIds: ['antipyretic_masking', 'immune_pyrexia'],
  },
  {
    id: 'sci_kids_eustachian',
    domain: 'anatomy',
    label: 'Why do kids get more ear infections?',
    question: 'What is different about a 7-year-old’s Eustachian tube compared to an adult’s?',
    conceptIds: ['eustachian_drainage'],
  },
];

export interface ScienceTutorReply {
  text: string;
  domain: ConceptDomain;
  depthBadge: 'Intuition' | 'Mechanism' | 'First Principles';
  followUpQuestion: string;
  conceptIds: string[];
  recommendedDepth: ConceptDepth;
}

/**
 * Socratic Science Mentor engine (Dr. Noor Al-Mansoor, PhD).
 * Guides Marina from everyday bedside intuition -> mechanism -> first-principles
 * Physics, Biology, Chemistry, and Anatomy without dumping a textbook wall.
 */
export function buildConceptStarterMessage(conceptId?: string): ScienceTutorMessage {
  const map: Record<string, { text: string; domain: ConceptDomain; followUp: string }> = {
    hydrostatic_ear_pressure: {
      domain: 'physics',
      text: 'Welcome to the Science Bench! Let’s look at the physics behind Leo’s 2 a.m. wake-up. When his swollen Eustachian tube seals the middle ear like a capped bottle, what do you think happens to the blood and fluid pressure around that trapped pocket when he lies flat instead of sitting upright?',
      followUp: 'Try guessing in plain words—think about gravity or holding your head upside down.',
    },
    acoustic_impedance: {
      domain: 'physics',
      text: 'Leo said voices sounded "under a blanket." A healthy eardrum vibrates easily when air molecules bump into it. What changes mechanically when thick liquid sits right behind a thin drumhead?',
      followUp: 'Think about tapping a hollow drum versus one filled with water.',
    },
    bacterial_vs_viral_cell: {
      domain: 'biology',
      text: 'Great place to dig deeper! Leo started with a 5-day viral cold, then developed a bacterial middle-ear infection. Before we name the molecule: why might a medicine designed to break open bacterial walls leave a virus completely untouched?',
      followUp: 'What structural armor do bacteria build that viruses don’t have?',
    },
    beta_lactam_pharmacology: {
      domain: 'chemistry',
      text: 'Here’s a classic pharmacology puzzle: Leo’s infection is just millimeters behind his eardrum, yet ear drops won’t reach it while a swallowed liquid does. What physical barrier blocks the drops, and what highway carries swallowed amoxicillin there?',
      followUp: 'Share your hunch—and if you like, guess why we needed Leo’s weight in kg!',
    },
    antipyretic_masking: {
      domain: 'chemistry',
      text: 'Mom gave Leo ibuprofen at 5:00 a.m., yet by 9:00 a.m. his temperature was already climbing back to 38.6 °C. Does ibuprofen fight the bacteria directly, or is it interrupting a different chemical signal?',
      followUp: 'Think about a house thermostat versus the fire in the fireplace.',
    },
    immune_pyrexia: {
      domain: 'biology',
      text: 'Leo’s temperature is 38.6 °C and his heart rate is a brisk 108 bpm—even though he isn’t running around. Why do you think the body deliberately turns up its own temperature and heart rate during an infection?',
      followUp: 'Share your intuition on what heat and faster blood flow do for immune cells.',
    },
    eustachian_drainage: {
      domain: 'anatomy',
      text: 'Look closely at Fig. 1 and Fig. 2 in the cutaway plate. Notice the narrow tube running from the middle ear down to the back of the throat. Why do young children clog that drainage path so much more easily after a simple runny nose than adults do?',
      followUp: 'Hint: think about both the angle of a ramp and how wide the pipe is.',
    },
    tympanic_landmarks: {
      domain: 'anatomy',
      text: 'In Leo’s healthy left ear, the otoscope light bounced back as a crisp shiny triangle (the cone of light). In his right ear, that triangle vanished. What changed about the shape and surface of the eardrum?',
      followUp: 'Picture shining a flashlight onto a flat mirror versus a bulging frosted dome.',
    },
  };

  const entry = conceptId ? map[conceptId] : undefined;
  if (entry) {
    return {
      id: `sci-init-${conceptId}-${Date.now()}`,
      sender: 'tutor',
      text: entry.text,
      domain: entry.domain,
      depthBadge: 'Intuition',
      followUpQuestion: entry.followUp,
    };
  }

  return {
    id: `sci-init-general-${Date.now()}`,
    sender: 'tutor',
    text: 'Hi Marina—I’m Dr. Noor. Whenever a clinical case sparks a "Wait, why does the body actually do that?" question, we can peel back the physics, biology, or chemistry together. What caught your curiosity in Leo’s ear exam?',
    domain: 'physics',
    depthBadge: 'Intuition',
    followUpQuestion: 'Ask anything freely, or pick a curiosity prompt below to start.',
  };
}

export function generateScienceTutorReply(
  rawInput: string,
  turnCount: number,
): ScienceTutorReply {
  const q = rawInput.toLowerCase();

  // Check if player is offering an explanatory hunch / mechanism answer (to reward 'applied' depth)
  const isExplainingMechanism =
    /\b(because|since|so that|causes|stops|blocks|gravity|pressure|blood|vessel|wall|membrane|barrier|vibrat|stiff|thermostat|hormone|prostaglandin|cox|peptidoglycan|capsid|horizontal|angle|drain|fluid|weight|dose)\b/i.test(
      q,
    ) && rawInput.trim().length >= 24;

  // 1. Physics: Hydrostatic pressure & supine thumping
  if (
    /\b(flat|pillow|lie|lying|supine|night|thump|2 a\.?m|pressure|gravity|tilt|hydrostatic|blood flow|head)\b/.test(
      q,
    )
  ) {
    if (isExplainingMechanism || turnCount >= 2) {
      return {
        domain: 'physics',
        depthBadge: 'First Principles',
        text: 'Spot-on intuition! Two physics effects stack together when Leo lies flat: first, gravity no longer helps fluid drain down the Eustachian slope; second, lying horizontal raises venous hydrostatic pressure (P = ρgh) in the head’s tiny blood vessels, swelling the middle-ear lining even tighter inside a rigid bony cavity. Because fluid is nearly incompressible, every heartbeat sends a tiny pressure pulse against the stretched tympanic membrane—that’s the literal "thumping"!',
        followUpQuestion:
          'Want to connect this to chemistry? Ask why a dose of ibuprofen calmed the thumping for 4 hours even though the fluid was still there.',
        conceptIds: ['hydrostatic_ear_pressure', 'eustachian_drainage'],
        recommendedDepth: isExplainingMechanism ? 'applied' : 'deep_dive',
      };
    }
    return {
      domain: 'physics',
      depthBadge: 'Mechanism',
      text: 'Great question! Picture the middle ear as a tiny rigid room sealed shut by a swollen Eustachian tube. When Leo sits upright, gravity pulls blood and fluid slightly downward away from his head. What happens to blood vessel fullness—and to fluid pressing against that tight drum—the moment he lies completely flat on his pillow?',
      followUpQuestion:
        'Try dragging the Head-Tilt slider above to 0° vs. 90°, then tell me what you notice about the eardrum curve.',
      conceptIds: ['hydrostatic_ear_pressure', 'eustachian_drainage'],
      recommendedDepth: 'deep_dive',
    };
  }

  // 2. Physics: Acoustic impedance & muffled hearing
  if (
    /\b(muffl|hear|sound|blanket|vibrat|acoustic|impedance|wave|underwater|quiet|deaf)\b/.test(
      q,
    )
  ) {
    if (isExplainingMechanism || turnCount >= 2) {
      return {
        domain: 'physics',
        depthBadge: 'First Principles',
        text: 'Exactly right! Sound waves traveling through air are low-density vibrations. Normally, air sits on both sides of the eardrum so the membrane flexes effortlessly and passes motion to the tiny middle-ear bones (ossicles). When dense liquid fills the chamber behind the drum, it creates an acoustic impedance mismatch—the drum stiffens, reflects incoming sound energy back out the canal, and dampens ossicle movement. That’s conductive hearing muffling!',
        followUpQuestion:
          'Bonus anatomy check: once the fluid drains and air returns, do you think Leo’s hearing returns completely to normal—and why?',
        conceptIds: ['acoustic_impedance', 'tympanic_landmarks'],
        recommendedDepth: isExplainingMechanism ? 'applied' : 'deep_dive',
      };
    }
    return {
      domain: 'physics',
      depthBadge: 'Mechanism',
      text: 'Love that observation! Think of the eardrum like the skin of a snare drum that needs air on both sides to vibrate freely. If you filled the inside of a drum with thick honey or water, what would happen to how easily the drumhead moves when sound waves hit it?',
      followUpQuestion:
        'Describe in your own words why liquid behind the membrane dulls sound transmission.',
      conceptIds: ['acoustic_impedance'],
      recommendedDepth: 'deep_dive',
    };
  }

  // 3. Biology: Bacteria vs Virus & secondary infection
  if (
    /\b(bacteria|virus|viral|cold|antibiotic|cell wall|peptidoglycan|capsid|germ|microbe|overgrowth)\b/.test(
      q,
    )
  ) {
    if (isExplainingMechanism || turnCount >= 2) {
      return {
        domain: 'biology',
        depthBadge: 'First Principles',
        text: 'You nailed the core biological divide! Bacteria are living single cells wrapped in a pressurized mesh armor called a peptidoglycan cell wall. Amoxicillin (a beta-lactam) latches onto the enzymes building that wall so the bacterium literally bursts from internal osmotic pressure. Viruses aren’t cells at all—just genetic code inside a protein coat (capsid) hijacking our own cells—so there is zero peptidoglycan wall for amoxicillin to grab. Notice how the 5-day viral cold merely swelled Leo’s Eustachian tube shut, creating a warm stagnant pool where everyday throat bacteria could multiply!',
        followUpQuestion:
          'Curious about the chemistry side? Ask why we scale amoxicillin by Leo’s exact weight (24 kg) rather than giving a flat dose.',
        conceptIds: ['bacterial_vs_viral_cell', 'beta_lactam_pharmacology'],
        recommendedDepth: isExplainingMechanism ? 'applied' : 'deep_dive',
      };
    }
    return {
      domain: 'biology',
      depthBadge: 'Mechanism',
      text: 'That is one of the most important questions in medicine. Bacteria and viruses both cause illness, yet they are built completely differently. Imagine a lock-and-key drug that breaks down brick walls: if bacteria live inside a rigid cell wall and viruses are just tiny protein envelopes, why does the antibiotic only stop one of them?',
      followUpQuestion:
        'Test "Bacteria" vs. "Virus" in the Bio & Chem Lab above, then share your takeaway in a sentence!',
      conceptIds: ['bacterial_vs_viral_cell'],
      recommendedDepth: 'deep_dive',
    };
  }

  // 4. Chemistry & Pharmacology: Drops vs Oral Amoxicillin & Weight-based dosing
  if (
    /\b(drop|amoxicillin|oral|swallow|blood|barrier|intact|weight|kg|dose|dosing|mg|pharma|beta-lactam|cross)\b/.test(
      q,
    )
  ) {
    if (isExplainingMechanism || turnCount >= 2) {
      return {
        domain: 'chemistry',
        depthBadge: 'First Principles',
        text: 'Brilliant reasoning! An intact tympanic membrane is a tough, water-tight three-layer barrier (outer skin, middle fibrous collagen, inner mucosa), so topical ear drops simply pool on the outside with ~0% crossing into the middle ear. Swallowed amoxicillin absorbs through the gut into the bloodstream, perfusing the inflamed mucosal capillaries right inside the middle-ear cavity. And we multiply by 24 kg because a child’s blood volume and kidney clearance scale with body mass—too low a concentration fails to saturate bacterial wall enzymes, while too high risks side effects.',
        followUpQuestion:
          'Wait—when would topical antibiotic ear drops actually work in a child’s ear?',
        conceptIds: ['beta_lactam_pharmacology', 'tympanic_landmarks'],
        recommendedDepth: isExplainingMechanism ? 'applied' : 'deep_dive',
      };
    }
    return {
      domain: 'chemistry',
      depthBadge: 'Mechanism',
      text: 'Think of the eardrum as a waterproof tent roof separating the outer ear canal from the middle-ear room behind it. If Leo’s eardrum is bulging but completely intact (no hole or ear tube), where do topical drops end up—and what internal transport network reaches the lining behind the eardrum?',
      followUpQuestion:
        'Try toggling "Topical Ear Drops" vs. "Oral Amoxicillin" in the lab above and tell me what path wins.',
      conceptIds: ['beta_lactam_pharmacology'],
      recommendedDepth: 'deep_dive',
    };
  }

  // 5. Chemistry / Biology: Ibuprofen, COX, Fever & Heart Rate
  if (
    /\b(ibuprofen|tylenol|acetaminophen|fever|pyrexia|mask|temp|thermostat|heart rate|108|tachycardia|cox|prostaglandin|inflamm)\b/.test(
      q,
    )
  ) {
    if (isExplainingMechanism || turnCount >= 2) {
      return {
        domain: 'chemistry',
        depthBadge: 'First Principles',
        text: 'Exactly! During infection, immune cells release chemical signals that tell enzymes called COX (cyclooxygenase) to produce prostaglandins. Those prostaglandins act on the brain’s hypothalamus like turning up a thermostat—raising body temperature (which slows some microbes and speeds immune cells) and nudging heart rate up (~10 bpm per °C of fever). Ibuprofen temporarily blocks COX for about 4–6 hours, lowering pain signals and resetting the thermostat downward—which is why Leo’s 5:00 a.m. dose wore off right as he arrived, revealing the persistent 38.6 °C fever underneath.',
        followUpQuestion:
          'Why is knowing the exact clock time of Mom’s ibuprofen dose so useful before choosing watchful waiting vs. amoxicillin?',
        conceptIds: ['antipyretic_masking', 'immune_pyrexia'],
        recommendedDepth: isExplainingMechanism ? 'applied' : 'deep_dive',
      };
    }
    return {
      domain: 'chemistry',
      depthBadge: 'Mechanism',
      text: 'Great catch noticing that 5:00 a.m. ibuprofen! Imagine a fever as your brain’s thermostat turned up by chemical messengers from the immune system. If ibuprofen temporarily turns that thermostat dial back down for ~4–6 hours without touching the bacteria in the ear, what happens around 9:00 a.m. when the drug clears?',
      followUpQuestion:
        'In your own words, why could skipping the home-medication question mislead a clinician?',
      conceptIds: ['antipyretic_masking', 'immune_pyrexia'],
      recommendedDepth: 'deep_dive',
    };
  }

  // 6. Anatomy: Pediatric Eustachian tube geometry, cone of light, mastoid bone
  if (
    /\b(kid|child|adult|eustachian|tube|angle|ramp|anatomy|cone|light|mastoid|tragus|ossicle|drum)\b/.test(
      q,
    )
  ) {
    if (isExplainingMechanism || turnCount >= 2) {
      return {
        domain: 'anatomy',
        depthBadge: 'First Principles',
        text: 'You’ve got sharp anatomical instincts! In young children, the Eustachian tube is shorter, narrower, and lies almost horizontal (~10°) compared to an adult’s steeper ~45° downward slope. That flatter geometry makes it far easier for nasal cold viruses to travel backward and far harder for gravity to drain swollen secretions. Meanwhile, pressing the tragus tests the outer canal cartilage, and pressing behind the ear checks the honeycombed mastoid bone directly connected to the middle ear—making sure infection hasn’t spread into bone!',
        followUpQuestion:
          'Want to jump into physics next? Ask why a horizontal tube makes lying flat at night hurt even more.',
        conceptIds: ['eustachian_drainage', 'tympanic_landmarks'],
        recommendedDepth: isExplainingMechanism ? 'applied' : 'deep_dive',
      };
    }
    return {
      domain: 'anatomy',
      depthBadge: 'Mechanism',
      text: 'Compare two drainpipes under a sink: one is wide and tilted steeply downward at 45°, while the other is narrow and nearly flat at 10°. Which one belongs to a 7-year-old—and what happens when a viral cold swells its lining by just a single millimeter?',
      followUpQuestion:
        'Share your guess—and notice how Fig. 1 and Fig. 2 in the cutaway plate show that exact tube.',
      conceptIds: ['eustachian_drainage'],
      recommendedDepth: 'deep_dive',
    };
  }

  // Default Socratic science nudge that encourages curiosity without lecturing
  return {
    domain: 'physics',
    depthBadge: isExplainingMechanism ? 'Mechanism' : 'Intuition',
    text: isExplainingMechanism
      ? 'I love how you’re reasoning from first principles! Every symptom Leo felt maps to a clean physical or biological mechanism: trapped fluid pressure (physics), bacterial cell walls vs. viral capsids (biology), and intact eardrum barriers + COX fever signals (chemistry).'
      : 'Great curiosity! To unpack that together without turning this into a textbook lecture, which layer do you want to zoom into first—Physics (fluid pressure & muffled sound), Biology (bacteria vs. viruses & fever), Chemistry (oral amoxicillin vs. ear drops & ibuprofen), or Anatomy (pediatric Eustachian tube & mastoid)?',
    followUpQuestion:
      'Pick a layer or share your own hunch about what’s happening behind Leo’s eardrum.',
    conceptIds: ['eustachian_drainage', 'hydrostatic_ear_pressure'],
    recommendedDepth: 'deep_dive',
  };
}
