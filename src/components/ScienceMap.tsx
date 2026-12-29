import { useEffect, useRef, useState } from 'react';
import { Maximize2, Volume2 } from 'lucide-react';
import { auscultationSynth as sound, lungPreset } from '../lib/auscultationAudio';
import type { CaseFile } from '../types/rounds';
import { ModalDialog } from './ModalDialog';

const lenses = ['Overview', 'Anatomy', 'Biology', 'Physics', 'Chemistry'] as const;
import maps from '../data/scienceMaps.json';
const asthmaPoints = [
  { x: 10, y: 12, title: 'Inside the lungs',
    science: {
      "Anatomy": "Follow the windpipe to its first fork. Each branch enters a lung, then divides into smaller tubes called bronchioles. The grape-like clusters at the ends are air sacs, or alveoli.",
      "Biology": "Air delivers oxygen to the sacs. Red blood cells pick it up in tiny vessels wrapped around each sac. Working muscles use that oxygen to release energy from food.",
      "Physics": "Millions of tiny sacs provide a large surface for gas exchange. Oxygen diffuses through their thin walls from higher oxygen pressure in the sacs to lower oxygen pressure in the incoming blood.",
      "Chemistry": "Inside red blood cells, oxygen binds reversibly to iron in hemoglobin. That reversible bond lets the blood pick up oxygen in the lungs and release it in tissues."
},
    text: 'Follow the windpipe as it splits into smaller airways. At the end of the branches are tiny air sacs, shown in the circle. Oxygen crosses their thin walls into the blood.' },
  { x: 92, y: 32, title: 'Easy airflow',
    science: {
      "Anatomy": "Look at the open circle. That space is the lumen, the passage for air. The lining faces the air. A band of smooth muscle wraps around the tube outside the lining.",
      "Biology": "The airway lining traps particles in mucus. Tiny moving hairs called cilia sweep mucus toward the throat, helping keep the passage clear.",
      "Physics": "When the diaphragm moves down, the chest expands and pressure in the lungs falls. Air flows in. As the lungs spring back, air flows out through the wide passage with little resistance.",
      "Chemistry": "Mucus contains long molecules called mucins that hold water. With enough water, this protective gel stays easy for the cilia to move."
},
    text: 'Look at the wide opening inside the tube. The muscle around it is relaxed. Air passes through easily. Listen for a soft breath in and a shorter, quieter breath out.' },
  { x: 92, y: 81, title: 'Why you hear a wheeze',
    science: {
      "Anatomy": "Compare the openings on the right. The muscle ring has tightened and the lining bulges inward. The yellow material is mucus. All three take space away from the air.",
      "Biology": "Sensitive airways can react to fast breathing in cold, dry air. The muscle tightens. Inflammation can also swell the lining and increase mucus. These changes can occur together.",
      "Physics": "Try Patient, then Normal. Narrowing raises resistance, making it harder to move air. During exhalation, pressure around the airway can squeeze it further. Vibrating airway walls can produce the whistle.",
      "Chemistry": "Airway cells can release chemical signals called leukotrienes. These signals can make smooth muscle contract and increase mucus. That helps explain how a tiny molecular signal can change a sound you hear."
},
    text: 'Compare the two openings. The muscle tightens, the lining swells, and mucus takes up space. As air squeezes out, the narrowed airway walls can vibrate like a reed. Listen for a whistle that lasts through the out-breath.' },
  { x: 9, y: 85, title: 'How a rescue inhaler helps',
    science: {
      "Anatomy": "Trace the mist from the mouthpiece. Some medicine reaches the lining of the branching airways and passes through to the surrounding muscle. The small circle shows a wider opening.",
      "Biology": "Relaxing the muscle gives air more room to move. Swelling and mucus can remain, which helps explain why an inhaler may bring only partial relief.",
      "Physics": "Compare the small circle with the narrow opening on the right. Widening the passage reduces resistance. The same pressure difference can now move more air.",
      "Chemistry": "Albuterol binds to beta-2 receptors on airway muscle cells. This raises the level of a messenger called cyclic AMP inside the cells. The muscle relaxes, the tube widens, and air moves more easily."
},
    text: 'The medicine travels down the airways. Albuterol relaxes the muscle around them. Look at the small circle near the inhaler. The passage opens wider, even though the lining may still be swollen.' },
];

type Illustration = { title: string; src: string; points: typeof asthmaPoints };
export const illustrations: Partial<Record<string, Illustration>> = {
  ...maps,
  pcp_003_asthma: { title: 'Inside the airways', src: '/media/room4-airways.jpg', points: asthmaPoints },
};

export function ScienceMap({ file, initial }: { file: CaseFile; initial: number }) {
  const { title, src, points } = illustrations[file.case_id]!;
  const respiratory = ['pcp_003_asthma', 'pcp_007_pneumonia'].includes(file.case_id);
  const alt = title + '. ' + points.map(p => p.title).join(', ');
  const [selected, select] = useState(initial);
  const [expanded, expand] = useState(false);
  const [playing, setPlaying] = useState('');
  const caption = useRef<HTMLElement>(null);
  const owned = useRef('');
  const lungs = file.sensory_media.auscultation_audio.lungs;
  function stop() {
    if (owned.current && sound.getActivePreset() === owned.current) sound.stop();
    owned.current = '';
  }
  useEffect(() => stop, []);
  function listen(preset: string) {
    const started = sound.play(preset, () => setPlaying(''));
    owned.current = started ? preset : '';
    setPlaying(owned.current);
  }
  function choose(index: number) {
    select(index);
    caption.current?.scrollTo(0, 0);
    stop();
    setPlaying('');
  }
  const [lens, setLens] = useState<typeof lenses[number]>('Overview');
  const point = points[selected];
  return (
    <>
      <h3 className="section-heading">{title}</h3>
      {file.case_id==='pcp_003_asthma' && <AirwayLab/>}
      <button className="airway-preview"  onClick={() => expand(true)} aria-label={file.case_id === 'pcp_003_asthma' ? 'Expand airway illustration' : 'Expand science illustration'}>
        <img src={src} alt={alt} />
        <span><Maximize2 size={15} /> Explore image</span>
      </button>
      <div className="airway-links">
        {points.map((p,i) => <button key={p.title} onClick={() => { choose(i); expand(true); }}>{i+1} · {p.title}</button>)}
      </div>
      {expanded && (
        <ModalDialog open fullscreen title={title} onClose={() => { stop(); setPlaying(''); expand(false); }}>
          <div className="airway-layout">
            <div className="airway-map">
              <img src={src} alt={alt} />
              {points.map((p,i) => (
                <button key={p.title} aria-label={p.title} aria-pressed={selected === i}
                  style={{ left: p.x > 50 ? '50%' : 0, top: p.y > 50 ? '50%' : 0 }}
                  onClick={() => choose(i)}>
                  <span style={{ left: (p.x % 50)*2+'%', top: (p.y % 50)*2+'%' }}>{i+1}</span>
                </button>
              ))}
            </div>
            <section ref={caption} className="airway-caption">
              <div aria-live="polite">
                <small>DR. NOOR　 /　 {selected+1} OF 4</small>
                <h2>{point.title}</h2>
              </div>
              <div className="airway-lenses" role="group" aria-label="Science perspective">
                {lenses.map(name => (
                  <button key={name} aria-pressed={lens === name} onClick={() => setLens(name)}>
                    {name}
                  </button>
                ))}
              </div>
              <div aria-live="polite">
                <p>{lens === 'Overview' ? point.text : point.science[lens]}</p>
              </div>
              {respiratory && <div className="airway-sounds" role="group" aria-label="Compare breathing sounds">
                {[['Normal', lungs.baseline_comparison], [file.case_id === 'pcp_007_pneumonia' ? 'Right lower back' : 'Patient', lungPreset(lungs.file, file.patient.vitals.rr)]].map(([label,preset]) =>
                  <button key={label} aria-pressed={playing === preset} onClick={() => listen(preset)}>
                    <Volume2 size={15} /> {playing === preset ? 'Stop ' : ''}{label}
                  </button>)}
              </div>}
              <button className="btn btn--primary"  onClick={() => choose((selected+1)%points.length)}>
                {selected === 3 ? 'Start again' : 'Next · '+points[selected+1].title}
              </button>
              <small>AI illustration{respiratory && ' · Simulated sounds'}</small>
            </section>
          </div>
        </ModalDialog>
      )}
    </>
  );
}

function AirwayLab(){
  const [width,setWidth]=useState(55);
  const [dose,give]=useState(false);
  const [playing,play]=useState(false);
  const diameter=dose?width+(100-width)*.65:width;
  const flow=(diameter/100)**4;
  const preset=diameter<65?'synth:wheeze@28':diameter<90?'synth:wheeze_soft@20':'synth:vesicular_normal@16';
  useEffect(()=>{
    if(!playing)return;
    if(!sound.play(preset)) play(false);
    return ()=>{if(sound.getActivePreset()===preset)sound.stop()};
  },[playing,preset]);
  return <details onToggle={e=>{if(!e.currentTarget.open)play(false)}} style={{padding:10,background:'#eff7f4',borderRadius:12}}>
    <summary style={{cursor:'pointer'}}>Try it · Change the airway</summary>
    <svg viewBox="0 0 310 105" width="100%" aria-label="Airway opening and relative flow" role="img">
      <circle cx="55" cy="52" r="49" fill="#cb7765"/>
      <circle cx="55" cy="52" r={diameter*.42} fill="#173d40"/>
      <text x="124" y="32">Relative airflow</text>
      <rect x="124" y="44" width="175" height="13" rx="5" fill="#c3d8d2"/>
      <rect x="124" y="44" width={175*flow} height="13" rx="5" fill="#087465"/>
      <text x="124" y="82">{Math.round(flow*100)}% of open tube</text>
    </svg>
    <label>Airway diameter · {Math.round(diameter)}%
      <input style={{width:'100%'}} type="range" min="35" max="100" value={width}
        onChange={e=>{setWidth(+e.target.value);give(false)}}/></label>
    <button className="btn" onClick={()=>play(!playing)}>{playing?'Stop sound':'Listen to airflow'}</button>
    <button className="btn" onClick={()=>give(!dose)}>{dose?'Undo bronchodilator':'Try bronchodilator'}</button>
    <p>Dr. Noor · {dose?'Relaxing airway muscle widens the opening. Swelling can remain.':'Try halving the diameter. What happens to flow?'}</p>
    <small>Ideal tube at fixed pressure, with smooth flow. The sounds and drug effect are illustrations. This experiment leaves the patient unchanged.</small>
  </details>
}
