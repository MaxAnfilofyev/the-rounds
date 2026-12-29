import type { CaseFile, ConceptDomain } from '../types/rounds';
import type { ScienceTutorReply } from './scienceTutorEngine';

type Topic = [label: string, question: string, explanation: string, keywords: RegExp];
const lessons: Record<string, Topic[]> = {
  pcp_002_strep: [
    [
      'Pain with swallowing',
      'Why does swallowing hurt?',
      'Swallowing moves the muscles around the throat. Inflammation makes nearby sensory nerves more sensitive to that movement.',
      /swallow|hurt|pain/,
    ],
    [
      'Tonsils',
      'What do the tonsils do?',
      'The tonsils contain immune cells that sample material entering through the mouth. An immune response can make them swell.',
      /tonsil|throat/,
    ],
    [
      'Neck nodes',
      'Why might the neck feel tender?',
      'Lymph from the throat drains into nodes in the neck. Immune activity there can make the nodes swell and feel tender.',
      /node|neck|lymph/,
    ],
    [
      'Throat swab',
      'What does a rapid throat swab detect?',
      'The test uses antibodies that bind to particular molecules from bacteria. That binding can produce a visible signal.',
      /test|swab|rapid/,
    ],
  ],
  pcp_003_asthma: [
    [
      'Wheezing',
      'What makes a wheeze sound musical?',
      'Air moving through narrowed airways can make their walls vibrate. The vibration creates a musical sound.',
      /wheez|sound/,
    ],
    [
      'Small airways',
      'Which parts of an airway can narrow?',
      'Smooth muscle surrounds the airway. When it contracts, the space available for airflow shrinks.',
      /airway|muscle/,
    ],
    [
      'Breathing out',
      'Why can breathing out be harder?',
      'Pressure around the small airways rises during forced exhalation. This can compress already narrow passages.',
      /expir|out|pressure/,
    ],
    [
      'Inhalers',
      'How can an inhaler change airflow?',
      'Some inhaled drugs bind to receptors that help airway muscle relax. A wider passage offers less resistance to airflow.',
      /inhal|drug|receptor/,
    ],
  ],
  pcp_004_cellulitis: [
    [
      'Skin warmth',
      'Why can one patch of skin feel warmer?',
      'Widening local blood vessels brings more warm blood to the area. Heat moves from blood into nearby tissue.',
      /warm|heat|hot/,
    ],
    [
      'Skin barrier',
      'Why does a small scrape matter?',
      'The outer layer of skin forms a physical barrier. A break creates a route into the tissue below.',
      /scrape|skin|barrier/,
    ],
    [
      'Swelling',
      'Where does the extra fluid come from?',
      'During inflammation, small blood vessels become more permeable. Fluid moves into the spaces between cells.',
      /swell|fluid/,
    ],
    [
      'Redness',
      'How do local signals change skin color?',
      'Chemical signals can widen small blood vessels. More blood near the surface can make skin look red.',
      /red|signal/,
    ],
  ],
  pcp_005_uti: [
    [
      'Bladder pressure',
      'Why might an almost empty bladder still feel full?',
      'Irritation can make nerves in the bladder wall signal urgency even when the bladder contains little urine.',
      /pressure|full|urgen|empty|frequen/,
    ],
    [
      'Bladder and kidneys',
      'How are the bladder and kidneys connected?',
      'The ureters carry urine from the kidneys to the bladder. The bladder sits low in the pelvis, while the kidneys sit higher toward the back.',
      /kidney|flank|back|ureter/,
    ],
    [
      'Burning',
      'Why might passing urine burn?',
      'Inflammation can make sensory nerves in the urinary tract more sensitive. Even ordinary urine flow can then feel painful.',
      /burn|pain|dysuria/,
    ],
    [
      'Urine dipstick',
      'How can a urine test strip change color?',
      'Different pads react to different substances. One detects nitrite, which some bacteria produce from nitrate in urine.',
      /nitrit|dipstick|test/,
    ],
  ],
  pcp_006_conjunctivitis: [
    [
      'Red eyes',
      'Why can the white of the eye look red?',
      'Small vessels in the clear tissue covering the white of the eye widen. The extra blood makes them more visible.',
      /red|vessel/,
    ],
    [
      'Eye surface',
      'How does the conjunctiva differ from the cornea?',
      'The conjunctiva lines the eyelids and covers the white of the eye. The clear cornea sits in front of the iris and helps focus light.',
      /cornea|surface|conjunct/,
    ],
    [
      'Sticky eyelids',
      'Why might eyelids stick together overnight?',
      'Fluid, mucus and cells can collect on the lashes. With less blinking during sleep, this material can dry into a crust.',
      /stick|crust|lid|discharge/,
    ],
    [
      'Tears',
      'What do tears do besides wet the eye?',
      'Tears contain proteins such as lysozyme that can break down parts of bacterial cell walls.',
      /tear|protein/,
    ],
  ],
  pcp_007_pneumonia: [
    [
      'Oxygen transfer',
      'How does fluid in air sacs affect oxygen transfer?',
      'Fluid takes up space normally filled by air. Blood passing those air sacs may pick up less oxygen.',
      /oxygen|fluid|transfer/,
    ],
    [
      'Air sacs',
      'Where does oxygen enter the blood?',
      'Tiny air sacs called alveoli sit next to capillaries. Oxygen crosses the thin barrier between air and blood.',
      /alveol|capillar|air sac/,
    ],
    [
      'Crackles',
      'What can cause crackles during a breath?',
      'Small airways can close and then reopen abruptly as the lungs expand. Each reopening can produce a brief popping sound.',
      /crackle|sound/,
    ],
    [
      'Oxygen transport',
      'What carries oxygen through the bloodstream?',
      'Most oxygen in the blood binds to hemoglobin in red blood cells. Oxygen saturation describes how many available binding sites carry oxygen.',
      /hemoglobin|saturat|transport/,
    ],
  ],
};
const domains: ConceptDomain[] = ['physics', 'anatomy', 'biology', 'chemistry'];
export function scienceFor(file: CaseFile) {
  const topics: Topic[] | undefined =
    file.delivery?.science.map((t) => [
      t.label,
      t.question,
      t.explanation,
      new RegExp(t.keywords.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i'),
    ]) ?? lessons[file.case_id];
  if (!topics) return null;
  const prompts = topics.map(([label, question, explanation], i) => ({
    explanation,
    label,
    question,
    id: file.case_id + '-' + i,
    domain: domains[i],
  }));
  return {
    prompts,
    reply(input: string, turn: number): ScienceTutorReply {
      let i = topics.findIndex((t) => t[1] === input);
      if (i < 0) i = topics.findIndex((t) => t[3].test(input.toLowerCase()));
      const matched = i >= 0;
      if (!matched) i = (turn - 1) % topics.length;
      return {
        text: matched
          ? topics[i][2]
          : 'Which observation from this visit would you like to explain? We can start with ' +
            topics[i][0].toLowerCase() +
            '.',
        domain: domains[i],
        depthBadge: matched ? 'Mechanism' : 'Intuition',
        followUpQuestion: matched ? topics[(i + 1) % topics.length][1] : topics[i][1],
        conceptIds: [],
        recommendedDepth: 'intuition',
      };
    },
  };
}
export function tutorContext(file: CaseFile) {
  const diagnosis: unknown = file.soap_ground_truth.diagnosis;
  const label =
    typeof diagnosis === 'string' ? diagnosis : (diagnosis as { primary_label?: string })?.primary_label;
  return [
    file.title,
    file.patient.name,
    file.patient.age + ' years old',
    file.patient.chief_complaint,
    file.patient.vitals.temp,
    label,
  ]
    .filter(Boolean)
    .join(' · ');
}
