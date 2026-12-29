import { useEffect, useState } from 'react';
import { ChevronDown, Volume2, VolumeX } from 'lucide-react';
import type { Guidance, Lesson, CoachAction } from './visitLessons';
import { usePatientVoice } from './patientVoice';

const targets: Record<CoachAction, string> = {
  stethoscope: 'Get stethoscope', legs: 'Examine legs', eyes: 'Inspect eyes',
  case_exam: 'Focused exam', touch: 'Use hands', urine_dipstick: 'Urine tests',
  maya: 'Talk to patient', notes: 'Medical records', temperature: 'Get thermometer',
  otoscope: 'Open otoscope', throat: 'Inspect throat', rapid_strep: 'Rapid strep',
  possibilities: 'Possibilities', plan: 'Treatment plan', finish: 'Finish visit',
};

export function Coach({ compact, notice, vocabulary, markCoached, lesson, mode, change, go, skip, hidden, quiet, panel, ask }: {
  compact: boolean; notice: string; vocabulary: string;
  markCoached: (id: string) => void; lesson: Lesson; mode: Guidance; change: (value: Guidance) => void;
  go: (action: CoachAction) => void; skip: () => void; hidden: boolean;
  quiet: boolean; panel: string; ask: () => void;
}) {
  const [hintFor, expand] = useState('');
  const expanded = hintFor === lesson.id;
  const [collapsed, collapse] = useState(false);
  const [why, explain] = useState(false);
  const [muted, mute] = useState(() => localStorage.getItem('rounds.chenMuted') === '1');
  const [idle, setIdle] = useState(false);
  const detailed = mode === 'Walkthrough' || expanded;
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 800px)').matches);
  useEffect(() => {
    const query = matchMedia('(max-width: 800px)');
    const update = () => setNarrow(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  const small = (compact && !expanded && !idle) || (narrow && panel === 'notes' && !expanded) || collapsed || (mode === 'On request' && !expanded);
  const text = (notice ? notice + ' ' : '') + lesson.goal + (detailed ? ' ' + lesson.hint : '');
  useEffect(() => {
    expand('');
    explain(false);
    setIdle(false);
  }, [lesson.id, mode]);
  useEffect(() => {
    if (hidden || panel || collapsed || mode === 'On request' || detailed) return;
    const timer = window.setTimeout(() => setIdle(true), 28000);
    return () => clearTimeout(timer);
  }, [hidden, panel, collapsed, mode, detailed, lesson.id]);
  useEffect(() => {
    if (!hidden && !small && detailed) markCoached(lesson.id);
  }, [hidden, small, detailed, lesson.id, markCoached]);
  const speech = usePatientVoice(!hidden && !quiet && !small && !muted,
    { id: lesson.id + (why ? '-why' : detailed ? '-hint' : '-goal'), text: why ? lesson.why : text }, 0.94);
  if (hidden) return null;
  if (small) return <button className="chen-coach-mini" onClick={() => { collapse(false); expand(lesson.id); }}>Dr. Chen · Help</button>;
  return <aside className="chen-coach" aria-label="Dr. Chen’s guidance">
    <header>
      <strong>Dr. Chen</strong>
      <select aria-label="Dr. Chen guidance level" value={mode} onChange={e => change(e.target.value as Guidance)}>
        <option>Walkthrough</option><option>Hints</option><option>Supervised</option><option>Check in</option><option>On request</option>
      </select>
      <button aria-label={muted ? 'Unmute Dr. Chen' : 'Mute Dr. Chen'} onClick={() => {
        localStorage.setItem('rounds.chenMuted', muted ? '0' : '1');
        mute(!muted);
        if (muted && !quiet) speech.toggle();
      }}>{muted ? <VolumeX size={16}/> : <Volume2 size={16}/>}</button>
      <button aria-label="Minimize guidance" onClick={() => collapse(true)}><ChevronDown size={17}/></button>
    </header>
    <div aria-live="polite">
      {notice && <p>{notice}</p>}
      <p><b>{lesson.goal}</b> {detailed && lesson.hint}</p>
      {why && <p>{lesson.why}</p>}
      {vocabulary && (detailed || why) && <small>{vocabulary}</small>}
    </div>
    <footer>
      {detailed ? <button className="coach-go" onClick={() => go(lesson.action)}>{targets[lesson.action]}</button>
        : <button className="coach-go" onClick={() => expand(lesson.id)}>{idle ? 'Need a hint?' : 'Show hint'}</button>}
      <button aria-expanded={why} onClick={() => explain(!why)}>Why?</button>
      <button onClick={ask}>Ask Chen</button>
      {lesson.id !== 'finish' && <button onClick={skip}>Skip</button>}
    </footer>
  </aside>;
}
